import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// ─── Types (mirror /api/bovinos/relatorios/financeiro response) ─────────────

export interface FinanceiroAnimalRow {
  earTag: string;
  name: string | null;
  mark: string | null;
  acquisitionCost: number | null;
  healthCost: number | null;
  salePrice: number | null;
  buyer: string | null;
  margin: number | null;
  saleDate: string | null;
  saleWeightKg: number | null;
}

export interface FinanceiroLoteRow {
  mark: string;
  totalIn: number;
  totalOut: number;
  healthCost: number;
  margin: number;
  count: number;
}

export interface FinanceiroPeriodRow {
  month: string;
  totalIn: number;
  totalOut: number;
  healthCost: number;
  margin: number;
}

export interface FinanceiroReport {
  overview: {
    totalRevenue: number;
    totalAcquisitionCost: number;
    totalHealthCost: number;
    totalMargin: number;
    soldCount: number;
  };
  perAnimal: FinanceiroAnimalRow[];
  perLote: FinanceiroLoteRow[];
  perPeriod: FinanceiroPeriodRow[];
}

// ─── Money helpers ───────────────────────────────────────────────────────────

/** R$ formatting; em-dash for null (never render NULL terms as 0). */
export function brl(v: number | null | undefined): string {
  if (v === null || v === undefined) return '—';
  return v.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** "2026-06" -> "jun/2026" */
export function monthLabel(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return month;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, 1);
  return format(d, 'MMM/yyyy', { locale: ptBR });
}

// ─── Colours & Config (identical to export-herd-pdf) ────────────────────────

const BRAND_GREEN: [number, number, number] = [22, 163, 74];
const HEADER_BG:   [number, number, number] = [240, 253, 244];
const SECTION_BG:  [number, number, number] = [249, 250, 251];
const BORDER:      [number, number, number] = [209, 213, 219];
const TEXT_DARK:   [number, number, number] = [17, 24, 39];
const TEXT_MUTED:  [number, number, number] = [107, 114, 128];

const MARGIN = 14;
const PAGE_W = 210;
const CONTENT_W = PAGE_W - MARGIN * 2;

function buildDoc(title: string) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = MARGIN;

  const addFooter = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    `Resumo financeiro · ${format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}`,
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
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...TEXT_DARK);
    doc.text(value, x, y + 7.5);
  });
  return y + 16;
}

// ─── FINANCIAL SUMMARY PDF ───────────────────────────────────────────────────

export function exportFinanceiroPDF(report: FinanceiroReport): void {
  const { doc, addFooter, addSection, getY, setY } = buildDoc('RELATÓRIO FINANCEIRO');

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
    ['Receita total', brl(report.overview.totalRevenue)],
    ['Custo de aquisição', brl(report.overview.totalAcquisitionCost)],
    ['Custo saúde', brl(report.overview.totalHealthCost)],
    ['Margem total', brl(report.overview.totalMargin)],
    ['Animais vendidos', String(report.overview.soldCount)],
  ]);
  setY(y);

  // ─── POR LOTE (marca) ────────────────────────────────────────────────────
  addSection('Resultado por lote (marca)');
  if (report.perLote.length > 0) {
    autoTable(doc, {
      ...tableTheme,
      startY: getY(),
      head: [['Marca', 'Animais', 'Entrada (custo)', 'Custo saúde', 'Saída (venda)', 'Margem']],
      body: report.perLote.map((l) => [
        l.mark,
        String(l.count),
        brl(l.totalIn),
        brl(l.healthCost),
        brl(l.totalOut),
        brl(l.margin),
      ]),
      columnStyles: { 1: { cellWidth: 22 } },
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setY((doc as any).lastAutoTable.finalY + 4);
  }

  // ─── POR PERÍODO (mês) ────────────────────────────────────────────────────
  if (report.perPeriod.length > 0) {
    addSection('Resultado por período (mês de saída)');
    autoTable(doc, {
      ...tableTheme,
      startY: getY(),
      head: [['Mês', 'Entrada (custo)', 'Saída (venda)', 'Margem']],
      body: report.perPeriod.map((p) => [
        monthLabel(p.month),
        brl(p.totalIn),
        brl(p.totalOut),
        brl(p.margin),
      ]),
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setY((doc as any).lastAutoTable.finalY + 4);
  }

  // ─── POR ANIMAL ───────────────────────────────────────────────────────────
  addSection(`Detalhe por animal — ${report.perAnimal.length} registro${report.perAnimal.length !== 1 ? 's' : ''}`);
  autoTable(doc, {
    ...tableTheme,
    startY: getY(),
    head: [['Brinco', 'Nome', 'Custo aquis.', 'Custo saúde', 'Preço venda', 'Comprador', 'Margem']],
    body: report.perAnimal.map((a) => [
      a.earTag,
      a.name ?? '—',
      brl(a.acquisitionCost),
      brl(a.healthCost),
      brl(a.salePrice),
      a.buyer ?? '—',
      brl(a.margin),
    ]),
    columnStyles: { 0: { cellWidth: 22 } },
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setY((doc as any).lastAutoTable.finalY + 4);

  addFooter();
  doc.save(`financeiro_${format(new Date(), 'yyyyMMdd')}.pdf`);
}
