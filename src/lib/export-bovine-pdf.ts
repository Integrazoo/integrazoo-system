import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format, differenceInDays, differenceInMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { Bovine } from './models/bovine';
import { Weighing } from './models/wheaning';
import { HealthEvent } from './models/health_event';
import { ReproductiveEvent } from './models/reproductive_event';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '—';
  try {
    return format(new Date(date), 'dd/MM/yyyy', { locale: ptBR });
  } catch {
    return '—';
  }
}

function computeAge(dob: Date | undefined | null): string {
  if (!dob) return '—';
  const now = new Date();
  const totalMonths = differenceInMonths(now, new Date(dob));
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years === 0 && months === 0) {
    const days = differenceInDays(now, new Date(dob));
    return `${days} dia${days !== 1 ? 's' : ''}`;
  }
  if (years === 0) return `${months} mês${months !== 1 ? 'es' : ''}`;
  if (months === 0) return `${years} ano${years !== 1 ? 's' : ''}`;
  return `${years} ano${years !== 1 ? 's' : ''} e ${months} mês${months !== 1 ? 'es' : ''}`;
}

function val(v: string | number | null | undefined, fallback = '—'): string {
  if (v === null || v === undefined || v === '') return fallback;
  return String(v);
}

// ─── Colours & Config ─────────────────────────────────────────────────────────

const BRAND_GREEN: [number, number, number] = [22, 163, 74];   // emerald-600
const HEADER_BG:   [number, number, number] = [240, 253, 244];  // emerald-50
const SECTION_BG:  [number, number, number] = [249, 250, 251];  // gray-50
const BORDER:      [number, number, number] = [209, 213, 219];  // gray-300
const TEXT_DARK:   [number, number, number] = [17, 24, 39];     // gray-900
const TEXT_MUTED:  [number, number, number] = [107, 114, 128];  // gray-500

const MARGIN = 14;
const PAGE_W = 210;
const CONTENT_W = PAGE_W - MARGIN * 2;

// ─── PDF Builder ──────────────────────────────────────────────────────────────

export interface ExportBovinePayload {
  bovine: Bovine;
  weighings: Weighing[];
  healthEvents: HealthEvent[];
  reproductiveEvents: ReproductiveEvent[];
  reproStats: any;
}

export function exportBovinePDF({
  bovine,
  weighings,
  healthEvents,
  reproductiveEvents,
  reproStats,
}: ExportBovinePayload): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const isFemale = bovine.sex === 'fêmea';
  let y = MARGIN;

  // ─── Page-number footer helper ──────────────────────────────────────────
  const addFooter = () => {
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(...TEXT_MUTED);
      const today = format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
      doc.text(`Gerado em ${today} · INTEGRAZOO`, MARGIN, 290);
      doc.text(`${i} / ${pageCount}`, PAGE_W - MARGIN, 290, { align: 'right' });
      // bottom line
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.3);
      doc.line(MARGIN, 287, PAGE_W - MARGIN, 287);
    }
  };

  // ─── Section heading helper ──────────────────────────────────────────────
  const addSection = (title: string): void => {
    if (y > 260) { doc.addPage(); y = MARGIN; }
    y += 4;
    doc.setFillColor(...SECTION_BG);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, y, CONTENT_W, 8, 1, 1, 'FD');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...BRAND_GREEN);
    doc.text(`■  ${title.toUpperCase()}`, MARGIN + 3, y + 5.5);
    y += 13;
  };

  // ─── Key-value row helper ────────────────────────────────────────────────
  const kv = (label: string, value: string, x: number, colW: number): void => {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...TEXT_MUTED);
    doc.text(label, x, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXT_DARK);
    doc.text(value, x, y + 4.5);
  };

  // ─── HEADER ─────────────────────────────────────────────────────────────────
  doc.setFillColor(...HEADER_BG);
  doc.setDrawColor(...BRAND_GREEN);
  doc.setLineWidth(0.5);
  doc.roundedRect(MARGIN, y, CONTENT_W, 26, 2, 2, 'FD');

  // Brand name
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BRAND_GREEN);
  doc.text('INTEGRAZOO', MARGIN + 5, y + 9);

  // Subtitle
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...TEXT_MUTED);
  doc.text('Sistema de Gestão Pecuária', MARGIN + 5, y + 15);

  // Title on right
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...TEXT_DARK);
  doc.text('FICHA DO BOVINO', PAGE_W - MARGIN - 5, y + 9, { align: 'right' });

  // Export date
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...TEXT_MUTED);
  doc.text(`Gerado em ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}`, PAGE_W - MARGIN - 5, y + 15, { align: 'right' });

  // Divider line
  doc.setDrawColor(...BRAND_GREEN);
  doc.setLineWidth(0.8);
  doc.line(MARGIN + 5, y + 18, PAGE_W - MARGIN - 5, y + 18);

  // Animal headline
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...TEXT_DARK);
  const headline = bovine.name ? `${bovine.name}  ·  Brinco ${bovine.earTag}` : `Brinco ${bovine.earTag}`;
  doc.text(headline, MARGIN + 5, y + 24);

  y += 34;

  // ─── IDENTIFICAÇÃO ──────────────────────────────────────────────────────────
  addSection('Identificação');

  const col1x = MARGIN;
  const col2x = MARGIN + CONTENT_W / 3;
  const col3x = MARGIN + (CONTENT_W / 3) * 2;
  const colW = CONTENT_W / 3;

  kv('Brinco', val(bovine.earTag), col1x, colW);
  kv('Nome / Apelido', val(bovine.name), col2x, colW);
  kv('Raça', val(bovine.breed), col3x, colW);
  y += 11;

  kv('Sexo', val(bovine.sex), col1x, colW);
  kv('Status', val(bovine.status), col2x, colW);
  kv('Marca', val(bovine.mark), col3x, colW);
  y += 11;

  if (bovine.breeding || bovine.observation) {
    if (bovine.breeding) {
      kv('Tipo de Reprodução', val(bovine.breeding), col1x, colW);
    }
    if (bovine.observation) {
      kv('Observação', val(bovine.observation), bovine.breeding ? col2x : col1x, CONTENT_W - (bovine.breeding ? colW : 0));
    }
    y += 11;
  }

  // ─── NASCIMENTO ─────────────────────────────────────────────────────────────
  addSection('Nascimento');

  kv('Data de Nascimento', formatDate(bovine.dateOfBirth), col1x, colW);
  kv('Idade Atual', computeAge(bovine.dateOfBirth), col2x, colW);
  kv('Peso ao Nascimento', bovine.weightInBirthKG ? `${bovine.weightInBirthKG} kg` : '—', col3x, colW);
  y += 11;

  // ─── GENEALOGIA ─────────────────────────────────────────────────────────────
  addSection('Genealogia');

  const fatherParts = [bovine.fatherName, bovine.fatherEarTag ? `(${bovine.fatherEarTag})` : null, bovine.fatherBreed].filter(Boolean);
  const motherParts = [bovine.motherName, bovine.motherEarTag ? `(${bovine.motherEarTag})` : null, bovine.motherBreed].filter(Boolean);

  const fatherStr = fatherParts.length ? fatherParts.join(' · ') : '—';
  const motherStr = motherParts.length ? motherParts.join(' · ') : '—';

  kv('Pai', fatherStr, col1x, CONTENT_W / 2);
  kv('Mãe', motherStr, col2x, CONTENT_W / 2);
  y += 11;

  // ─── PESAGENS ───────────────────────────────────────────────────────────────
  addSection(`Pesagens  (${weighings.length} registro${weighings.length !== 1 ? 's' : ''})`);

  if (weighings.length === 0) {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(...TEXT_MUTED);
    doc.text('Nenhuma pesagem registrada.', MARGIN, y);
    y += 8;
  } else {
    const sorted = [...weighings].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const weighingRows = sorted.map((w, i) => {
      let gmdStr = '—';
      if (i > 0) {
        const prev = sorted[i - 1];
        const days = differenceInDays(new Date(w.date), new Date(prev.date));
        if (days > 0) {
          const gmd = (Number(w.weightKG) - Number(prev.weightKG)) / days;
          gmdStr = gmd.toFixed(3);
        }
      }
      return [formatDate(w.date), `${val(w.weightKG)} kg`, gmdStr];
    });

    autoTable(doc, {
      startY: y,
      head: [['Data', 'Peso (kg)', 'GMD (kg/dia)']],
      body: weighingRows,
      margin: { left: MARGIN, right: MARGIN },
      styles: { fontSize: 8, cellPadding: 2.5, textColor: TEXT_DARK },
      headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      alternateRowStyles: { fillColor: [247, 254, 249] },
      columnStyles: {
        0: { cellWidth: 35 },
        1: { cellWidth: 35 },
        2: { cellWidth: 40 },
      },
      tableLineColor: BORDER,
      tableLineWidth: 0.2,
    });
    y = (doc as any).lastAutoTable.finalY + 4;
  }

  // ─── SANIDADE ───────────────────────────────────────────────────────────────
  addSection(`Sanidade  (${healthEvents.length} registro${healthEvents.length !== 1 ? 's' : ''})`);

  if (healthEvents.length === 0) {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(...TEXT_MUTED);
    doc.text('Nenhum evento de saúde registrado.', MARGIN, y);
    y += 8;
  } else {
    const healthRows = healthEvents
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map(h => [
        formatDate(h.date),
        val(h.eventType),
        val(h.productName),
        val(h.dose),
        val(h.batchNumber),
        h.withdrawalDays != null ? `${h.withdrawalDays}d` : '—',
        formatDate(h.nextDueDate),
        val(h.observation),
      ]);

    autoTable(doc, {
      startY: y,
      head: [['Data', 'Tipo', 'Produto', 'Dose', 'Lote', 'Carência', 'Próxima', 'Observação']],
      body: healthRows,
      margin: { left: MARGIN, right: MARGIN },
      styles: { fontSize: 7, cellPadding: 2, textColor: TEXT_DARK, overflow: 'ellipsize' },
      headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7 },
      alternateRowStyles: { fillColor: [247, 254, 249] },
      columnStyles: {
        0: { cellWidth: 22 },
        1: { cellWidth: 26 },
        2: { cellWidth: 28 },
        3: { cellWidth: 18 },
        4: { cellWidth: 18 },
        5: { cellWidth: 18 },
        6: { cellWidth: 22 },
        7: { cellWidth: 'auto' },
      },
      tableLineColor: BORDER,
      tableLineWidth: 0.2,
    });
    y = (doc as any).lastAutoTable.finalY + 4;
  }

  // ─── REPRODUÇÃO (fêmea only) ─────────────────────────────────────────────────
  if (isFemale) {
    addSection(`Reprodução  (${reproductiveEvents.length} evento${reproductiveEvents.length !== 1 ? 's' : ''})`);

    // Stats row
    const avgIEP = reproStats?.intervalsDays?.length
      ? Math.round(reproStats.intervalsDays.reduce((a: number, b: number) => a + b, 0) / reproStats.intervalsDays.length)
      : null;

    const statsItems = [
      ['Taxa de Prenhez', reproStats?.pregnancyRate != null ? `${reproStats.pregnancyRate}%` : '—'],
      ['IEP Médio', avgIEP != null ? `${avgIEP} dias` : '—'],
      ['IPP', reproStats?.ippDays ? `${Math.round(reproStats.ippDays / 30)} meses` : '—'],
    ];

    const statColW = CONTENT_W / 3;
    statsItems.forEach(([label, value], i) => {
      const x = MARGIN + i * statColW;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...TEXT_MUTED);
      doc.text(label, x, y);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...TEXT_DARK);
      doc.text(value, x, y + 7);
    });
    y += 17;

    if (reproductiveEvents.length === 0) {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(...TEXT_MUTED);
      doc.text('Nenhum evento reprodutivo registrado.', MARGIN, y);
      y += 8;
    } else {
      const reproRows = reproductiveEvents
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .map(r => [
          formatDate(r.date),
          val(r.eventType),
          val(r.result),
          val(r.bullEarTag),
          val(r.observation),
        ]);

      autoTable(doc, {
        startY: y,
        head: [['Data', 'Tipo de Evento', 'Resultado', 'Brinco do Touro', 'Observação']],
        body: reproRows,
        margin: { left: MARGIN, right: MARGIN },
        styles: { fontSize: 8, cellPadding: 2.5, textColor: TEXT_DARK, overflow: 'ellipsize' },
        headStyles: { fillColor: BRAND_GREEN, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
        alternateRowStyles: { fillColor: [247, 254, 249] },
        columnStyles: {
          0: { cellWidth: 25 },
          1: { cellWidth: 40 },
          2: { cellWidth: 28 },
          3: { cellWidth: 33 },
          4: { cellWidth: 'auto' },
        },
        tableLineColor: BORDER,
        tableLineWidth: 0.2,
      });
      y = (doc as any).lastAutoTable.finalY + 4;
    }
  }

  addFooter();

  const filename = `bovino_${bovine.earTag}_${format(new Date(), 'yyyyMMdd')}.pdf`;
  doc.save(filename);
}
