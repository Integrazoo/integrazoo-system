/**
 * Demo/seed script — creates a self-contained demonstration account with rich,
 * realistic data across EVERY table so the app looks good in a live demo.
 *
 * Run:  npm run seed:demo
 *   (which is)  node --env-file=.env node_modules/tsx/dist/cli.mjs scripts/seed-demo.ts
 *
 * Idempotent: if the demo user already exists it is deleted first (ON DELETE
 * CASCADE wipes all of its herd/paddock/protocol data), then re-seeded fresh.
 *
 * Login after seeding:
 *   email:    demo@integrazoo.com
 *   password: demo1234
 */
import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { eq } from 'drizzle-orm';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import * as schema from '../src/db/schema';

const {
  user, bovine, weighing, disposal, reproductiveEvent,
  healthEvent, sanitaryProtocol, paddock, bovinePaddockMovement,
} = schema;

const DEMO_EMAIL = 'demo@integrazoo.com';
const DEMO_PASSWORD = 'demo1234';
const DEMO_NAME = 'Fazenda Demonstração';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL not set (run with --env-file=.env)');

const sql = neon(process.env.DATABASE_URL);
const db = drizzle({ client: sql, schema });

// Mirror of src/lib/auth.ts so the seeded password hashes with better-auth's
// own scrypt and the account can actually log in.
const auth = betterAuth({
  database: drizzleAdapter(db, { provider: 'pg' }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      role: { type: 'string', required: true, defaultValue: 'USER' },
    },
  },
});

// ── Deterministic pseudo-randomness so re-runs produce identical demo data ──
function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260630);
const pick = <T>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const randInt = (a: number, b: number) => Math.floor(rand() * (b - a + 1)) + a;
const chance = (p: number) => rand() < p;

// Fixed "today" so the growth curves / due-dates stay stable across runs.
const NOW = new Date('2026-06-30T12:00:00Z');
const DAY = 86_400_000;
const daysAgo = (n: number) => new Date(NOW.getTime() - n * DAY);
const monthsAgo = (m: number) => daysAgo(Math.round(m * 30.4));
const ymd = (d: Date) => d.toISOString().slice(0, 10); // for `date` columns
const money = (n: number) => n.toFixed(2); // for `numeric` columns

type Insert<T> = T extends { $inferInsert: infer I } ? I : never;

async function main() {
  console.log('▶ Seeding demo account…');

  // 1. Clean slate — cascade delete removes every dependent row.
  const existing = await db.select({ id: user.id }).from(user).where(eq(user.email, DEMO_EMAIL));
  if (existing.length) {
    console.log('  · existing demo user found, deleting (cascade)…');
    await db.delete(user).where(eq(user.email, DEMO_EMAIL));
  }

  // 2. Create the user through better-auth so the password hash is valid.
  const signUp = await auth.api.signUpEmail({
    body: { email: DEMO_EMAIL, password: DEMO_PASSWORD, name: DEMO_NAME },
  });
  const userId = signUp.user.id;
  console.log(`  · user created: ${userId}`);

  // 3. Paddocks (piquetes)
  const paddockDefs: Omit<Insert<typeof paddock>, 'userId' | 'id'>[] = [
    { name: 'Piquete Sede', areaHectares: '12.50', forageType: 'Braquiária (B. brizantha)', notes: 'Piquete próximo ao curral' },
    { name: 'Piquete do Fundo', areaHectares: '20.00', forageType: 'Capim Mombaça', notes: 'Maior área de pastejo' },
    { name: 'Piquete da Represa', areaHectares: '8.00', forageType: 'Tifton 85', notes: 'Acesso a água natural' },
    { name: 'Piquete da Sede II', areaHectares: '10.75', forageType: 'Panicum Zuri', notes: null },
    { name: 'Curral / Enfermaria', areaHectares: '1.00', forageType: null, notes: 'Manejo e observação sanitária', active: true },
  ];
  const paddockRows = paddockDefs.map((p) => ({ ...p, userId, id: crypto.randomUUID() }));
  await db.insert(paddock).values(paddockRows);
  const grazing = paddockRows.slice(0, 4); // exclude the pen from normal rotation
  console.log(`  · ${paddockRows.length} piquetes`);

  // 4. Herd
  const femaleBreeds = ['Girolando', 'Holandês', 'Gir Leiteiro', 'Nelore', 'Jersey'];
  const maleBreeds = ['Nelore', 'Angus', 'Brahman', 'Girolando'];
  const femaleNames = ['Mimosa', 'Estrela', 'Malhada', 'Pintada', 'Boneca', 'Flor', 'Jóia', 'Preciosa', 'Lua', 'Princesa', 'Girafa', 'Chita', 'Baleia', 'Cometa', 'Aurora'];
  const maleNames = ['Trovão', 'Titã', 'Sultão', 'Faraó', 'Chefe', 'Valente', 'Rei', 'Zeus'];
  const bullStuds = ['REM 2801', 'FIV Nelore Elite', 'Touro Angus Cruz', 'Reprodutor Gir 445'];

  type Animal = {
    earTag: string; sex: 'macho' | 'fêmea'; breed: string; name: string | null;
    dob: Date; birthKg: number; matureKg: number; adg: number; acquired: boolean;
    paddockId: string; status: 'ativo' | 'vendido' | 'finalizado' | 'morto';
    disposalReason?: 'venda' | 'finalizado' | 'morte'; disposalDate?: Date;
  };

  const HERD_SIZE = 32;
  const animals: Animal[] = [];
  // Predetermine which animals are disposed (for a realistic mix on the reports).
  const disposedPlan: Record<number, 'venda' | 'finalizado' | 'morte'> = {
    4: 'venda', 9: 'venda', 15: 'venda', 21: 'morte', 27: 'finalizado', 30: 'venda',
  };

  for (let i = 1; i <= HERD_SIZE; i++) {
    const isFemale = chance(0.62);
    const sex = isFemale ? 'fêmea' : 'macho';
    const ageMonths = randInt(3, 96); // 3 months … 8 years
    const dob = monthsAgo(ageMonths);
    const breed = isFemale ? pick(femaleBreeds) : pick(maleBreeds);
    const named = chance(0.55);
    const matureKg = isFemale ? randInt(430, 520) : randInt(560, 720);
    const acquired = chance(0.4);

    const reason = disposedPlan[i];
    let status: Animal['status'] = 'ativo';
    let disposalDate: Date | undefined;
    if (reason) {
      status = reason === 'venda' ? 'vendido' : reason === 'morte' ? 'morto' : 'finalizado';
      disposalDate = daysAgo(randInt(15, 400));
    }

    animals.push({
      earTag: String(1000 + i),
      sex,
      breed,
      name: named ? (isFemale ? pick(femaleNames) : pick(maleNames)) : null,
      dob,
      birthKg: randInt(28, 42),
      matureKg,
      adg: 0.45 + rand() * 0.45, // 0.45–0.90 kg/dia
      acquired,
      paddockId: pick(grazing).id,
      status,
      disposalReason: reason,
      disposalDate,
    });
  }

  const bovineRows: Insert<typeof bovine>[] = animals.map((a) => {
    const base: Insert<typeof bovine> = {
      earTag: a.earTag,
      name: a.name,
      sex: a.sex,
      breed: a.breed,
      status: a.status,
      mark: chance(0.3) ? `Ferro ${randInt(1, 9)}` : null,
      reproduction: a.sex === 'fêmea' && chance(0.5) ? pick(['monta', 'inseminação artificial'] as const) : null,
      observation: chance(0.2) ? 'Animal dócil, bom escore corporal.' : null,
      dateOfBirth: ymd(a.dob),
      weightInBirthKG: a.birthKg,
      userId,
      currentPaddockId: a.status === 'ativo' ? a.paddockId : null,
    };
    if (a.acquired) {
      base.acquisitionDate = ymd(monthsAgo(randInt(1, 40)));
      base.acquisitionCost = money(randInt(1800, 6500));
    } else {
      // Born on the farm → carry some genealogy.
      base.fatherEarTag = chance(0.5) ? String(900 + randInt(1, 40)) : null;
      base.fatherName = pick(bullStuds);
      base.fatherBreed = a.breed;
      base.motherEarTag = chance(0.5) ? String(800 + randInt(1, 40)) : null;
      base.motherName = pick(femaleNames);
      base.motherBreed = pick(femaleBreeds);
    }
    return base;
  });
  await db.insert(bovine).values(bovineRows);
  console.log(`  · ${bovineRows.length} bovinos`);

  // 5. Weighings — a time series per animal for growth analytics.
  const weighingRows: Insert<typeof weighing>[] = [];
  for (const a of animals) {
    const start = a.dob.getTime() > monthsAgo(22).getTime() ? a.dob : monthsAgo(22);
    const end = a.disposalDate ?? NOW;
    let cursor = start.getTime();
    let first = true;
    while (cursor <= end.getTime()) {
      const ageDays = (cursor - a.dob.getTime()) / DAY;
      // Bounded growth toward mature weight, plus a little noise.
      const projected = Math.min(a.matureKg, a.birthKg + a.adg * ageDays);
      const noise = randInt(-8, 8);
      const kg = Math.max(a.birthKg, Math.round(projected + noise));
      weighingRows.push({
        weightKG: kg,
        date: new Date(cursor),
        bovineEarTag: a.earTag,
        bovineUserId: userId,
      });
      // First reading anchors near birth, then ~every 75–95 days.
      cursor += (first ? randInt(60, 90) : randInt(75, 95)) * DAY;
      first = false;
    }
  }
  await db.insert(weighing).values(weighingRows);
  console.log(`  · ${weighingRows.length} pesagens`);

  // 6. Reproductive events — realistic cycles for adult females.
  const repRows: Insert<typeof reproductiveEvent>[] = [];
  for (const a of animals) {
    if (a.sex !== 'fêmea') continue;
    const ageMonthsNow = (NOW.getTime() - a.dob.getTime()) / DAY / 30.4;
    if (ageMonthsNow < 20) continue;
    const cycles = randInt(1, 2);
    for (let c = 0; c < cycles; c++) {
      const service = daysAgo(randInt(60, 800));
      if (a.disposalDate && service.getTime() > a.disposalDate.getTime()) continue;
      const method = pick(['inseminação', 'monta'] as const);
      repRows.push({
        eventType: method,
        result: 'na',
        bullEarTag: pick(bullStuds),
        date: service,
        bovineEarTag: a.earTag,
        bovineUserId: userId,
        observation: method === 'inseminação' ? 'IATF - protocolo hormonal' : 'Monta natural controlada',
      });
      const pregnant = chance(0.75);
      const diag = new Date(service.getTime() + 35 * DAY);
      repRows.push({
        eventType: 'diagnóstico de gestação',
        result: pregnant ? 'positiva' : 'negativa',
        date: diag,
        bovineEarTag: a.earTag,
        bovineUserId: userId,
        observation: 'Palpação retal / ultrassom',
      });
      const calving = new Date(service.getTime() + 287 * DAY);
      if (pregnant && calving.getTime() <= NOW.getTime()) {
        repRows.push({
          eventType: 'parto',
          result: chance(0.85) ? 'normal' : 'cesarea',
          date: calving,
          bovineEarTag: a.earTag,
          bovineUserId: userId,
          observation: 'Bezerro(a) nascido(a) sem intercorrências.',
        });
      }
    }
  }
  await db.insert(reproductiveEvent).values(repRows);
  console.log(`  · ${repRows.length} eventos reprodutivos`);

  // 7. Health events
  const healthRows: Insert<typeof healthEvent>[] = [];
  for (const a of animals) {
    if (a.status !== 'ativo') continue;
    // Foot-and-mouth campaign (last was May 2026 → next Nov 2026)
    healthRows.push({
      eventType: 'vacinação',
      productName: 'Vacina Aftosa (Febre Aftosa)',
      dose: '5 mL',
      batchNumber: `AFT-${randInt(1000, 9999)}`,
      withdrawalDays: 0,
      date: monthsAgo(1 + rand()),
      nextDueDate: new Date('2026-11-01T00:00:00Z'),
      cost: money(3.5),
      observation: 'Campanha nacional de vacinação.',
      bovineEarTag: a.earTag,
      bovineUserId: userId,
    });
    // Deworming
    const dw = daysAgo(randInt(90, 160));
    healthRows.push({
      eventType: 'vermifugação',
      productName: pick(['Ivermectina 1%', 'Doramectina', 'Albendazole']),
      dose: `${randInt(6, 20)} mL`,
      batchNumber: `VER-${randInt(1000, 9999)}`,
      withdrawalDays: 21,
      date: dw,
      nextDueDate: new Date(dw.getTime() + 120 * DAY),
      cost: money(randInt(4, 9)),
      bovineEarTag: a.earTag,
      bovineUserId: userId,
    });
    // Occasional individual treatment
    if (chance(0.22)) {
      healthRows.push({
        eventType: pick(['tratamento', 'exame', 'consulta veterinária'] as const),
        productName: pick(['Oxitetraciclina LA', 'Anti-inflamatório', 'Suplemento mineral injetável']),
        dose: `${randInt(5, 15)} mL`,
        batchNumber: `TRT-${randInt(1000, 9999)}`,
        withdrawalDays: pick([0, 14, 28]),
        date: daysAgo(randInt(10, 200)),
        cost: money(randInt(15, 80)),
        observation: pick(['Casco / claudicação', 'Reação vacinal leve', 'Verminose - reforço']),
        bovineEarTag: a.earTag,
        bovineUserId: userId,
      });
    }
  }
  await db.insert(healthEvent).values(healthRows);
  console.log(`  · ${healthRows.length} eventos de saúde`);

  // 8. Sanitary protocols (herd-wide)
  const protocolRows: Insert<typeof sanitaryProtocol>[] = [
    {
      userId, name: 'Febre Aftosa', eventType: 'vacinação', productName: 'Vacina Aftosa',
      audience: 'todos', scheduleType: 'calendario', scheduleMonths: [5, 11], graceDays: 20,
      withdrawalDays: 0, active: true, observation: 'Campanha oficial - maio e novembro.',
    },
    {
      userId, name: 'Brucelose (B19)', eventType: 'vacinação', productName: 'Vacina B19',
      audience: 'novilhas', minAgeMonths: 3, maxAgeMonths: 8, scheduleType: 'calendario',
      scheduleMonths: [3, 9], graceDays: 15, active: true, observation: 'Fêmeas de 3 a 8 meses.',
    },
    {
      userId, name: 'Vermifugação estratégica', eventType: 'vermifugação', productName: 'Ivermectina 1%',
      audience: 'todos', scheduleType: 'intervalo', intervalDays: 120, graceDays: 15,
      withdrawalDays: 21, active: true, observation: 'A cada 4 meses (águas / seca / transição).',
    },
    {
      userId, name: 'Clostridioses', eventType: 'vacinação', productName: 'Polivalente Clostridial',
      audience: 'bezerros', minAgeMonths: 4, scheduleType: 'calendario', scheduleMonths: [4],
      graceDays: 30, active: true, observation: 'Carbúnculo sintomático / gangrena gasosa.',
    },
    {
      userId, name: 'Raiva (morcego hematófago)', eventType: 'vacinação', productName: 'Vacina Anti-rábica',
      audience: 'todos', scheduleType: 'calendario', scheduleMonths: [7], graceDays: 30,
      active: false, observation: 'Protocolo inativo - baixa incidência na região.',
    },
  ];
  await db.insert(sanitaryProtocol).values(protocolRows);
  console.log(`  · ${protocolRows.length} protocolos sanitários`);

  // 9. Disposals (saídas) for the disposed animals.
  const disposalRows: Insert<typeof disposal>[] = [];
  for (const a of animals) {
    if (!a.disposalReason || !a.disposalDate) continue;
    // Last known weight for this animal → basis for sale weight.
    const last = weighingRows
      .filter((w) => w.bovineEarTag === a.earTag)
      .sort((x, y) => y.date!.getTime() - x.date!.getTime())[0];
    const w = last?.weightKG ?? Math.round(a.matureKg * 0.9);
    const row: Insert<typeof disposal> = {
      reason: a.disposalReason,
      date: a.disposalDate,
      bovineEarTag: a.earTag,
      bovineUserId: userId,
    };
    if (a.disposalReason === 'venda') {
      row.saleWeightKg = w;
      row.salePrice = money(w * (11 + rand() * 3)); // ~R$11–14 / kg vivo
      row.buyer = pick(['Frigorífico Boi Forte', 'JBS Unidade Regional', 'Leilão Agropecuária Central', 'Comprador particular']);
      row.observation = 'Venda para abate / engorda.';
    } else if (a.disposalReason === 'morte') {
      row.observation = pick(['Timpanismo', 'Acidente no pasto', 'Complicações no parto']);
    } else {
      row.observation = 'Descarte por baixo desempenho reprodutivo.';
    }
    disposalRows.push(row);
  }
  await db.insert(disposal).values(disposalRows);
  console.log(`  · ${disposalRows.length} saídas (disposals)`);

  // 10. Paddock movement log (rotations + entries)
  const movementRows: Insert<typeof bovinePaddockMovement>[] = [];
  for (const a of animals) {
    // Entry movement for acquired animals.
    if (a.acquired && a.status === 'ativo') {
      movementRows.push({
        reason: 'entrada',
        date: monthsAgo(randInt(1, 20)),
        fromPaddockId: null,
        toPaddockId: a.paddockId,
        bovineEarTag: a.earTag,
        bovineUserId: userId,
        observation: 'Entrada no rebanho (compra).',
      });
    }
    // A rotation for ~half the active herd.
    if (a.status === 'ativo' && chance(0.5)) {
      const from = pick(grazing).id;
      if (from !== a.paddockId) {
        movementRows.push({
          reason: pick(['rotacao', 'manejo', 'sanitario'] as const),
          date: daysAgo(randInt(20, 180)),
          fromPaddockId: from,
          toPaddockId: a.paddockId,
          bovineEarTag: a.earTag,
          bovineUserId: userId,
          observation: 'Rotação de pastagem.',
        });
      }
    }
  }
  if (movementRows.length) await db.insert(bovinePaddockMovement).values(movementRows);
  console.log(`  · ${movementRows.length} movimentações de piquete`);

  console.log('\n✅ Demo seed complete.');
  console.log('   ────────────────────────────');
  console.log(`   Login: ${DEMO_EMAIL}`);
  console.log(`   Senha: ${DEMO_PASSWORD}`);
  console.log('   ────────────────────────────');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  });
