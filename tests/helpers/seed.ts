import { db } from '@/db';
import {
  user,
  bovine,
  weighing,
  disposal,
  reproductiveEvent,
  healthEvent,
  paddock,
} from '@/db/schema';

export async function seedUser(id: string, email = `${id}@example.com`) {
  await db.insert(user).values({ id, name: id, email, role: 'USER' });
}

export async function seedBovine(
  userId: string,
  earTag: string,
  extra: Record<string, unknown> = {}
) {
  await db
    .insert(bovine)
    .values({ earTag, sex: 'macho', userId, ...extra } as typeof bovine.$inferInsert);
}

export async function seedWeighing(userId: string, earTag: string, weightKG = 120) {
  await db
    .insert(weighing)
    .values({ bovineUserId: userId, bovineEarTag: earTag, weightKG });
}

export async function seedDisposal(userId: string, earTag: string, reason = 'venda') {
  await db.insert(disposal).values({
    bovineUserId: userId,
    bovineEarTag: earTag,
    reason: reason as typeof disposal.$inferInsert.reason,
  });
}

export async function seedReproductiveEvent(userId: string, earTag: string) {
  await db.insert(reproductiveEvent).values({
    bovineUserId: userId,
    bovineEarTag: earTag,
    eventType: 'inseminação',
  });
}

export async function seedHealthEvent(userId: string, earTag: string) {
  await db.insert(healthEvent).values({
    bovineUserId: userId,
    bovineEarTag: earTag,
    eventType: 'vacinação',
  });
}

export async function seedPaddock(userId: string, id: string, name: string) {
  await db.insert(paddock).values({ id, name, userId });
}
