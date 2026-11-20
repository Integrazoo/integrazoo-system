import { formatKg } from "@/lib/utils";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// ─── Types (mirror /api/bovinos/relatorios response) ────────────────────────

export interface HerdRosterRow {
  earTag: string;
  name: string | null;
  sex: string;
  status: string;
  breed: string | null;
  ageMonths: number | null;
  classification: string;
  currentWeight: number | null;
  gmd: number | null;
}

export interface HerdReport {
  overview: {
    total: number;
    active: number;
    averageWeight: number | null;
    averageWeightMale: number | null;
    averageWeightFemale: number | null;
  };
  distribution: {
    byStatus: Array<{ status: string; count: number }>;
    bySex: Array<{ sex: string; count: number }>;
    byClass: Array<{ key: string; label: string; count: number }>;
  };
  performers: {
    topGMD: HerdRosterRow[];
    bottomGMD: HerdRosterRow[];
  };
  roster: HerdRosterRow[];
}

export interface PredictedCalving {
  bovineEarTag: string;
  bovineName: string | null;
  bovineBreed: string | null;
  expectedBirthDate: string;
  daysUntilBirth: number;
}

export interface HerdReproduction {
  pregnancyRate: number | null;
  avgIEPDays: number | null;
  avgIPPDays: number | null;
}

export interface ExportHerdPayload {
  report: HerdReport;
  reproduction?: HerdReproduction | null;
  breedGMD?: Array<{ breed: string; avgGMD: number }> | null;
  predictedCalvings?: PredictedCalving[] | null;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function val(v: string | number | null | undefined, fallback = '—'): string {
  if (v === null || v === undefined || v === '') return fallback;
  return String(v);
}

function ageLabel(months: number | null): string {
  if (months == null) return '—';
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (years === 0) return `${months}m`;
  if (rem === 0) return `${years}a`;
  return `${years}a ${rem}m`;
}

const classLabel: Record<string, string> = {
  bezerro: 'Bezerro(a)',
  novilha: 'Novilha/Garrote',
  vaca: 'Vaca/Touro',
  sem_idade: '—',
};

// ─── Colours & Config (identical to export-bovine-pdf) ──────────────────────

const BRAND_GREEN: [number, number, number] = [22, 163, 74];
const HEADER_BG:   [number, number, number] = [240, 253, 244];
const SECTION_BG:  [number, number, number] = [249, 250, 251];
const BORDER:      [number, number, number] = [209, 213, 219];
const TEXT_DARK:   [number, number, number] = [17, 24, 39];
const TEXT_MUTED:  [number, number, number] = [107, 114, 128];

const MARGIN = 14;
const PAGE_W = 210;
const CONTENT_W = PAGE_W - MARGIN * 2;

// ─── Shared document scaffolding ─────────────────────────────────────────────

function buildDoc(title: string) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = MARGIN;

  const addFooter = () => {
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(...TEXT_MUTED);
      const today = format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
      doc.text(`Gerado em ${today} · INTEGRAZOO`, MARGIN, 290);
      doc.text(`${i} / ${pageCount}`, PAGE_W - MARGIN, 290, { align: 'right' });
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.3);
      doc.line(MARGIN, 287, PAGE_W - MARGIN, 287);
    }
  };

  const addSection = (heading: string): void => {
    if (y > 260) { doc.addPage(); y = MARGIN; }
    y += 4;
    doc.setFillColor(...SECTION_BG);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, y, CONTENT_W, 8, 1, 1, 'FD');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...BRAND_GREEN);
    doc.text(`■  ${heading.toUpperCase()}`, MARGIN + 3, y + 5.5);
    y += 13;
  };

  // ─── HEADER ─────────────────────────────────────────────────────────────
  doc.setFillColor(...HEADER_BG);
  doc.setDrawColor(...BRAND_GREEN);
  doc.setLineWidth(0.5);
  doc.roundedRect(MARGIN, y, CONTENT_W, 26, 2, 2, 'FD');

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BRAND_GREEN);
  doc.text('INTEGRAZOO', MARGIN + 5, y + 9);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...TEXT_MUTED);
  doc.text('Sistema de Gestão Pecuária', MARGIN + 5, y + 15);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...TEXT_DARK);
  doc.text(title, PAGE_W - MARGIN - 5, y + 9, { align: 'right' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...TEXT_MUTED);
  doc.text(
    `Gerado em ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`,
    PAGE_W - MARGIN - 5, y + 15, { align: 'right' },
  );

  doc.setDrawColor(...BRAND_GREEN);
  doc.setLineWidth(0.8);
  doc.line(MARGIN + 5, y + 18, PAGE_W - MARGIN - 5, y + 18);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...TEXT_DARK);
  doc.text(
    `Resumo do rebanho · ${format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}`,
    MARGIN + 5, y + 24,
  );

  y += 34;

  return {
    doc,
    addFooter,
    addSection,
    getY: () => y,
    setY: (v: number) => { y = v; },
  };
}

// ─── Stat-cell row (big numbers) ─────────────────────────────────────────────

function drawStats(
  doc: jsPDF,
  y: number,
  items: Array<[string, string]>,
): number {
  const colW = CONTENT_W / items.length;
  items.forEach(([label, value], i) => {
    const x = MARGIN + i * colW;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...TEXT_MUTED);
    doc.text(label, x, y);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...TEXT_DARK);
    doc.text(value, x, y + 7.5);
  });
  return y + 16;
}

// ─── HERD SUMMARY PDF ────────────────────────────────────────────────────────

export function exportHerdPDF({
  report,
  reproduction,
  breedGMD,
  predictedCalvings,
}: ExportHerdPayload): void {
  const { doc, addFooter, addSection, getY, setY } = buildDoc('RELATÓRIO DO REBANHO');

  const tableTheme = {
    margin: { left: MARGIN, right: MARGIN },
    styles: { fontSize: 8, cellPadding: 2.5, textColor: TEXT_DARK, overflow: 'ellipsize' as const },
    headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255] as [number, number, number], fontStyle: 'bold' as const, fontSize: 8 },
    alternateRowStyles: { fillColor: [247, 254, 249] as [number, number, number] },
    tableLineColor: BORDER,
    tableLineWidth: 0.2,
  };

  // ─── VISÃO GERAL ────────────────────────────────────────────────────────
  addSection('Visão geral');
  let y = drawStats(doc, getY(), [
    ['Total de animais', String(report.overview.total)],
    ['Ativos', String(report.overview.active)],
    ['Peso médio (fêmea)', report.overview.averageWeightFemale != null ? formatKg(report.overview.averageWeightFemale) : '—'],
    ['Peso médio (macho)', report.overview.averageWeightMale != null ? formatKg(report.overview.averageWeightMale) : '—'],
  ]);
  setY(y);

  // ─── COMPOSIÇÃO ────────────────────────────────────────────────────────
  addSection('Composição do rebanho');

  const total = report.overview.total || 1;
  const statusRows = report.distribution.byStatus.map((s) => [
    s.status, String(s.count), `${((s.count / total) * 100).toFixed(1)}%`,
  ]);
  autoTable(doc, {
    ...tableTheme,
    startY: getY(),
    head: [['Status', 'Qtd.', '% do total']],
    body: statusRows,
    columnStyles: { 0: { cellWidth: 60 }, 1: { cellWidth: 30 }, 2: { cellWidth: 40 } },
  });
  setY((doc as any).lastAutoTable.finalY + 4);

  const activeTotal = report.overview.active || 1;
  const classRows = report.distribution.byClass.map((c) => [
    c.label, String(c.count), `${((c.count / activeTotal) * 100).toFixed(1)}%`,
  ]);
  autoTable(doc, {
    ...tableTheme,
    startY: getY(),
    head: [['Classe (animais ativos)', 'Qtd.', '% dos ativos']],
    body: classRows,
    columnStyles: { 0: { cellWidth: 90 }, 1: { cellWidth: 30 }, 2: { cellWidth: 40 } },
  });
  setY((doc as any).lastAutoTable.finalY + 4);

  // ─── REPRODUÇÃO ─────────────────────────────────────────────────────────
  if (reproduction) {
    addSection('Reprodução');
    y = drawStats(doc, getY(), [
      ['Taxa de prenhez', reproduction.pregnancyRate != null ? `${reproduction.pregnancyRate}%` : '—'],
      ['IEP médio', reproduction.avgIEPDays != null ? `${reproduction.avgIEPDays} dias` : '—'],
      ['IPP médio', reproduction.avgIPPDays != null ? `${Math.round(reproduction.avgIPPDays / 30)} meses` : '—'],
    ]);
    setY(y);
  }

  // ─── PARTOS PREVISTOS ────────────────────────────────────────────────────
  if (predictedCalvings && predictedCalvings.length > 0) {
    addSection(`Partos esperados (próximos 30 dias) — ${predictedCalvings.length}`);
    const rows = predictedCalvings.map((c) => [
      c.bovineEarTag,
      val(c.bovineName),
      val(c.bovineBreed),
      c.expectedBirthDate ? format(new Date(c.expectedBirthDate + 'T00:00:00'), 'dd/MM/yyyy') : '—',
      `${c.daysUntilBirth}d`,
    ]);
    autoTable(doc, {
      ...tableTheme,
      startY: getY(),
      head: [['Brinco', 'Nome', 'Raça', 'Previsão', 'Faltam']],
      body: rows,
      columnStyles: { 0: { cellWidth: 28 }, 3: { cellWidth: 30 }, 4: { cellWidth: 22 } },
    });
    setY((doc as any).lastAutoTable.finalY + 4);
  }

  // ─── DESEMPENHO (GMD) ────────────────────────────────────────────────────
  addSection('Desempenho — ganho médio diário');

  if (breedGMD && breedGMD.length > 0) {
    autoTable(doc, {
      ...tableTheme,
      startY: getY(),
      head: [['Raça', 'GMD médio (kg/dia)']],
      body: breedGMD.map((b) => [b.breed, b.avgGMD.toFixed(3)]),
      columnStyles: { 0: { cellWidth: 90 }, 1: { cellWidth: 50 } },
    });
    setY((doc as any).lastAutoTable.finalY + 4);
  }

  const perfRow = (r: HerdRosterRow) => [
    r.earTag,
    val(r.name),
    val(r.breed),
    r.gmd != null ? `${r.gmd.toFixed(3)} kg/d` : '—',
  ];

  if (report.performers.topGMD.length > 0) {
    autoTable(doc, {
      ...tableTheme,
      startY: getY(),
      head: [['Maiores GMD — brinco', 'Nome', 'Raça', 'GMD']],
      body: report.performers.topGMD.map(perfRow),
      columnStyles: { 0: { cellWidth: 45 }, 3: { cellWidth: 35 } },
    });
    setY((doc as any).lastAutoTable.finalY + 4);
  }

  if (report.performers.bottomGMD.length > 0) {
    autoTable(doc, {
      ...tableTheme,
      startY: getY(),
      head: [['Menores GMD — brinco', 'Nome', 'Raça', 'GMD']],
      body: report.performers.bottomGMD.map(perfRow),
      columnStyles: { 0: { cellWidth: 45 }, 3: { cellWidth: 35 } },
    });
    setY((doc as any).lastAutoTable.finalY + 4);
  }

  addFooter();
  doc.save(`rebanho_${format(new Date(), 'yyyyMMdd')}.pdf`);
}

// ─── ROSTER (one row per animal) PDF ────────────────────────────────────────

export function exportHerdRosterPDF(roster: HerdRosterRow[]): void {
  const { doc, addFooter, addSection, getY, setY } = buildDoc('RELAÇÃO DE ANIMAIS');

  addSection(`Relação de animais — ${roster.length} registro${roster.length !== 1 ? 's' : ''}`);

  if (roster.length === 0) {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(...TEXT_MUTED);
    doc.text('Nenhum animal cadastrado.', MARGIN, getY());
  } else {
    const rows = roster.map((r) => [
      r.earTag,
      val(r.name),
      r.sex,
      r.status,
      val(r.breed),
      ageLabel(r.ageMonths),
      classLabel[r.classification] ?? '—',
      r.currentWeight != null ? `${r.currentWeight} kg` : '—',
    ]);

    autoTable(doc, {
      startY: getY(),
      head: [['Brinco', 'Nome', 'Sexo', 'Status', 'Raça', 'Idade', 'Classe', 'Peso atual']],
      body: rows,
      margin: { left: MARGIN, right: MARGIN },
      styles: { fontSize: 7.5, cellPadding: 2, textColor: TEXT_DARK, overflow: 'ellipsize' },
      headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
      alternateRowStyles: { fillColor: [247, 254, 249] },
      columnStyles: {
        0: { cellWidth: 22 },
        2: { cellWidth: 18 },
        3: { cellWidth: 22 },
        5: { cellWidth: 20 },
        6: { cellWidth: 28 },
        7: { cellWidth: 22 },
      },
      tableLineColor: BORDER,
      tableLineWidth: 0.2,
    });
    setY((doc as any).lastAutoTable.finalY + 4);
  }

  addFooter();
  doc.save(`relacao_animais_${format(new Date(), 'yyyyMMdd')}.pdf`);
}
