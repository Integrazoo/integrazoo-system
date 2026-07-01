'use client';

import { useEffect, useState } from 'react';
import {
  Layers,
  TrendingUp,
  Table as TableIcon,
  FileDown,
  Loader2,
  AlertCircle,
  DollarSign,
} from 'lucide-react';
import { toast } from 'sonner';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SectionHead } from '@/components/ui/section-head';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { FinanceiroPeriodChart } from '@/components/reports/financeiro-period-chart';
import { FinanceiroAnimalTable } from '@/components/reports/financeiro-animal-table';
import {
  exportFinanceiroPDF,
  brl,
  type FinanceiroReport,
} from '@/lib/export-financeiro-pdf';

function FinanceiroSkeleton() {
  return (
    <div className="p-6 md:p-10 max-w-screen-2xl">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-px bg-border rounded-xl overflow-hidden border mb-10">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="bg-card p-5 space-y-3">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-28" />
          </div>
        ))}
      </div>
      <div className="space-y-10">
        <Card><CardContent className="pt-6"><Skeleton className="h-60" /></CardContent></Card>
        <Card><CardContent className="pt-6"><Skeleton className="h-64" /></CardContent></Card>
      </div>
    </div>
  );
}

function marginClass(value: number): string {
  return value > 0 ? 'text-emerald-600' : value < 0 ? 'text-red-600' : 'text-muted-foreground';
}

export default function FinanceiroPage() {
  const [report, setReport] = useState<FinanceiroReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/bovinos/relatorios/financeiro');
        if (!res.ok) throw new Error('Falha ao buscar relatório financeiro');
        setReport(await res.json());
      } catch (error) {
        console.error(error);
        toast.error('Não foi possível carregar o relatório financeiro.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleExport = () => {
    if (!report) return;
    setExporting(true);
    try {
      exportFinanceiroPDF(report);
      toast.success('Relatório financeiro exportado.');
    } catch (e) {
      console.error(e);
      toast.error('Erro ao gerar PDF. Tente novamente.');
    } finally {
      setExporting(false);
    }
  };

  if (isLoading) return <FinanceiroSkeleton />;

  if (!report) {
    return (
      <div className="p-6 md:p-10 max-w-screen-2xl">
        <EmptyState
          icon={AlertCircle}
          title="Não foi possível carregar o financeiro"
          description="O relatório financeiro não pôde ser carregado agora. Verifique sua conexão e atualize a página."
        />
      </div>
    );
  }

  const { overview, perLote, perPeriod, perAnimal } = report;

  return (
    <div className="p-6 md:p-10 max-w-screen-2xl">
      {/* ── Header ─────────────────────────────────────────────── */}
      <PageHeader
        className="mb-6"
        title="Financeiro"
        description="Custos de aquisição, receitas de venda e margem por animal"
        actions={
          <Button onClick={handleExport} disabled={exporting} className="gap-2">
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
            {exporting ? 'Gerando PDF…' : 'Exportar PDF'}
          </Button>
        }
      />

      {/* ── Overview band ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-px bg-border rounded-xl overflow-hidden border mb-10">
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <span className="text-[13px] font-medium text-muted-foreground">Receita total</span>
          <div className="text-[24px] leading-none font-extrabold tabular-nums text-ink">
            {brl(overview.totalRevenue)}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">somente vendas registradas</p>
        </div>
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <span className="text-[13px] font-medium text-muted-foreground">Custo de aquisição</span>
          <div className="text-[24px] leading-none font-extrabold tabular-nums text-ink">
            {brl(overview.totalAcquisitionCost)}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">total investido na compra</p>
        </div>
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <span className="text-[13px] font-medium text-muted-foreground">Custo de manejo</span>
          <div className="text-[24px] leading-none font-extrabold tabular-nums text-ink">
            {brl(overview.totalHealthCost)}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">vacinas, remédios e tratamentos</p>
        </div>
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <span className="text-[13px] font-medium text-muted-foreground">Margem total</span>
          <div className={cn('text-[24px] leading-none font-extrabold tabular-nums', marginClass(overview.totalMargin))}>
            {brl(overview.totalMargin)}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">venda − aquisição − manejo</p>
        </div>
        <div className="bg-card p-5 flex flex-col gap-2.5">
          <span className="text-[13px] font-medium text-muted-foreground">Animais vendidos</span>
          <div className="text-[24px] leading-none font-extrabold tabular-nums text-ink">
            {overview.soldCount}
          </div>
          <p className="text-xs text-muted-foreground mt-auto">com preço de venda</p>
        </div>
      </div>

      <div className="space-y-10">
        {/* ── Por lote ─────────────────────────────────────────── */}
        <section>
          <SectionHead icon={Layers} title="Resultado por lote" sub="Agrupado pela marca/sinal do animal" />
          <Card>
            <CardContent className="pt-6">
              {perLote.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Marca</TableHead>
                        <TableHead className="text-right">Animais</TableHead>
                        <TableHead className="text-right">Entrada (custo)</TableHead>
                        <TableHead className="text-right">Custo saúde</TableHead>
                        <TableHead className="text-right">Saída (venda)</TableHead>
                        <TableHead className="text-right">Margem</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {perLote.map((l) => (
                        <TableRow key={l.mark}>
                          <TableCell className="font-medium">{l.mark}</TableCell>
                          <TableCell className="text-right tabular-nums">{l.count}</TableCell>
                          <TableCell className="text-right tabular-nums">{brl(l.totalIn)}</TableCell>
                          <TableCell className="text-right tabular-nums">{brl(l.healthCost)}</TableCell>
                          <TableCell className="text-right tabular-nums">{brl(l.totalOut)}</TableCell>
                          <TableCell className={cn('text-right tabular-nums font-semibold', marginClass(l.margin))}>
                            {brl(l.margin)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
                  <Layers className="h-8 w-8 text-muted-foreground/25" />
                  <p className="text-sm text-muted-foreground">
                    Nenhum dado financeiro por lote ainda.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* ── Por período ──────────────────────────────────────── */}
        <section>
          <SectionHead icon={TrendingUp} title="Resultado por período" sub="Entrada, saída e margem por mês de venda" />
          <Card>
            <CardContent className="pt-6">
              <FinanceiroPeriodChart data={perPeriod} />
            </CardContent>
          </Card>
        </section>

        {/* ── Por animal ───────────────────────────────────────── */}
        <section>
          <SectionHead icon={TableIcon} title="Detalhe por animal" sub="Custo, venda, comprador e margem por animal" />
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-ink flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                {perAnimal.length} animai{perAnimal.length !== 1 ? 's' : ''}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <FinanceiroAnimalTable rows={perAnimal} />
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
