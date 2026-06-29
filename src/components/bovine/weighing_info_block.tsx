'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import {
  Calendar as CalendarIcon,
  PlusCircle,
  BarChart3,
  LineChart as LineChartIcon,
  Save,
  XCircle,
  TrendingUp,
  Scale,
  Hash,
  Trash2,
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  ResponsiveRecordList,
  RecordListColumn,
} from '@/components/ui/responsive-record-list';
import { Bovine } from '@/lib/models/bovine';
import { Weighing } from '@/lib/models/wheaning';
import { checkWeightVariation } from '@/lib/utils/bovine-calculations';
import { toast } from 'sonner';

type NewWeighingData = {
  date: Date | undefined;
  weightKG: number | '';
};

type WeighingHistoryBlockProps = {
  bovineData: Bovine;
  initialWeighingData: Weighing[] | null;
  onSave: (data: any) => Promise<void>;
  /** Incrementing this value opens the "add weighing" dialog (used by hero quick-action). */
  openAddSignal?: number;
};

// ── Custom Chart Tooltip ───────────────────────────────────────────────────
function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: any[];
  label?: string;
}) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs">
      <p className="font-medium text-muted-foreground">{label}</p>
      <p className="font-bold text-primary mt-0.5">
        {Number(payload[0].value).toFixed(1)}
        <span className="ml-1 font-normal text-muted-foreground">kg</span>
      </p>
    </div>
  );
}

export default function WeighingHistoryBlock({
  bovineData,
  initialWeighingData,
  onSave,
  openAddSignal,
}: WeighingHistoryBlockProps) {
  const [weighings, setWeighings] = useState<Weighing[]>([]);
  const [newWeighingData, setNewWeighingData] = useState<NewWeighingData>({
    date: new Date(),
    weightKG: '',
  });
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [variationPrompt, setVariationPrompt] = useState<{
    previous: number;
    next: number;
  } | null>(null);

  useEffect(() => {
    if (initialWeighingData) {
      const sortedData = [...initialWeighingData].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      );
      setWeighings(sortedData);
    } else {
      setWeighings([]);
    }
  }, [initialWeighingData]);

  // Hero quick-action: open the add dialog when the signal increments.
  useEffect(() => {
    if (openAddSignal) {
      handleCancel();
      setDialogOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openAddSignal]);

  const handleSave = async () => {
    if (!newWeighingData.date || !newWeighingData.weightKG) {
      setError('A data e o peso são obrigatórios.');
      return;
    }

    // Sanity check against the most recent weighing (weighings are sorted asc).
    // window.confirm is blocked in iOS standalone PWA mode, so we surface the
    // confirmation via an AlertDialog and resume the save on confirm.
    const newWeight = Number(newWeighingData.weightKG);
    const lastWeight =
      weighings.length > 0
        ? Number(weighings[weighings.length - 1].weightKG)
        : null;
    const variation = checkWeightVariation(newWeight, lastWeight);
    if (variation) {
      setVariationPrompt({ previous: variation.previous, next: variation.next });
      return;
    }

    await persistWeighing();
  };

  const persistWeighing = async () => {
    if (!newWeighingData.date || !newWeighingData.weightKG) return;

    const dataToSaveForApi = {
      date: newWeighingData.date,
      weightKG: Number(newWeighingData.weightKG),
      bovineEarTag: bovineData.earTag,
    };

    try {
      await onSave(dataToSaveForApi);
      const newWeighingForState: Weighing = {
        ...dataToSaveForApi,
        id: crypto.randomUUID(),
        date: dataToSaveForApi.date,
      };
      setWeighings((prev) =>
        [...prev, newWeighingForState].sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
        ),
      );
      handleCancel();
      setDialogOpen(false);
    } catch (apiError) {
      console.error('Falha ao salvar a pesagem:', apiError);
      setError('Não foi possível salvar a pesagem. Tente novamente.');
    }
  };

  const handleDelete = async (weighingId: string) => {
    try {
      const res = await fetch(`/api/bovinos/pesagens?id=${weighingId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Falha ao excluir');
      setWeighings((prev) => prev.filter((w) => w.id !== weighingId));
      toast.success('Pesagem excluída');
    } catch {
      toast.error('Erro ao excluir pesagem');
    }
  };

  const handleCancel = () => {
    setNewWeighingData({ date: new Date(), weightKG: '' });
    setError('');
  };

  const chartData = useMemo(
    () =>
      weighings.map((w) => ({
        date: format(new Date(w.date), 'dd/MM/yy'),
        peso: Number(w.weightKG),
      })),
    [weighings],
  );

  const displayWeighings = useMemo(() => {
    const reversed = [...weighings].reverse();
    return showAll ? reversed : reversed.slice(0, 10);
  }, [weighings, showAll]);

  const stats = useMemo(() => {
    if (weighings.length < 2) return null;
    const sorted = [...weighings].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const days = differenceInDays(new Date(last.date), new Date(first.date));
    if (days === 0) return null;
    const gmd = (Number(last.weightKG) - Number(first.weightKG)) / days;
    const totalGain = Number(last.weightKG) - Number(first.weightKG);
    return { gmd: gmd.toFixed(3), totalGain, count: weighings.length };
  }, [weighings]);

  const columns: RecordListColumn<Weighing>[] = [
    {
      key: 'date',
      label: 'Data',
      mobileVisible: true,
      renderCell: (w) =>
        format(new Date(w.date), "dd 'de' MMM 'de' yyyy", { locale: ptBR }),
    },
    {
      key: 'weightKG',
      label: 'Peso',
      className: 'text-right',
      mobileVisible: true,
      renderCell: (w) => (
        <span className="font-semibold tabular-nums">
          {w.weightKG}
          <span className="ml-1 text-xs font-normal text-muted-foreground">
            kg
          </span>
        </span>
      ),
    },
  ];

  return (
    <Card className="overflow-hidden pt-0 gap-0">
      <div className="flex items-center justify-between gap-3 bg-muted/30 border-b px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <BarChart3 className="h-4 w-4" />
          </div>
          <span className="font-semibold text-sm">Histórico de Pesagem</span>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="shrink-0">
              <PlusCircle className="h-4 w-4 mr-1.5" /> Adicionar
            </Button>
          </DialogTrigger>

          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                Pesagem do bovino {bovineData.earTag}
              </DialogTitle>
              <DialogDescription>
                Insira a data e o peso do animal.
              </DialogDescription>
            </DialogHeader>

            {error && (
              <p className="text-sm text-destructive bg-destructive/5 border border-destructive/20 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4">
              <div className="space-y-2 md:col-span-2 w-full">
                <Label>Data da Pesagem</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !newWeighingData.date && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {newWeighingData.date
                        ? format(newWeighingData.date, 'PPP', { locale: ptBR })
                        : 'Escolha uma data'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={newWeighingData.date}
                      onSelect={(date) =>
                        setNewWeighingData({
                          ...newWeighingData,
                          date: date ?? undefined,
                        })
                      }
                      autoFocus
                      disabled={(date) =>
                        date > new Date() || date < new Date('1900-01-01')
                      }
                      locale={ptBR}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2 md:col-span-1">
                <Label htmlFor="weightKG">Peso (kg)</Label>
                <Input
                  id="weightKG"
                  type="number"
                  inputMode="decimal"
                  enterKeyHint="done"
                  placeholder="Ex: 120"
                  value={newWeighingData.weightKG}
                  onChange={(e) =>
                    setNewWeighingData({
                      ...newWeighingData,
                      weightKG:
                        e.target.value === '' ? '' : Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <DialogFooter className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  handleCancel();
                  setDialogOpen(false);
                }}
              >
                <XCircle className="h-4 w-4 mr-1" /> Cancelar
              </Button>
              <Button onClick={handleSave}>
                <Save className="h-4 w-4 mr-1" /> Salvar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <CardContent className="space-y-6 pt-6">
        {/* ── Stats Strip ────────────────────────────────────────────── */}
        {stats && (
          <div className="grid grid-cols-3 gap-3">
            <StatTile
              icon={<TrendingUp className="h-3.5 w-3.5" />}
              label="GMD"
              value={stats.gmd}
              unit="kg/dia"
            />
            <StatTile
              icon={<Scale className="h-3.5 w-3.5" />}
              label="Ganho Total"
              value={`${stats.totalGain > 0 ? '+' : ''}${stats.totalGain}`}
              unit="kg"
            />
            <StatTile
              icon={<Hash className="h-3.5 w-3.5" />}
              label="Pesagens"
              value={String(stats.count)}
            />
          </div>
        )}

        {/* ── Chart ────────────────────────────────────────────────── */}
        {weighings.length > 1 && (
          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-sm font-semibold mb-4 flex items-center gap-2 text-muted-foreground uppercase tracking-wide">
              <LineChartIcon className="h-4 w-4" />
              Evolução do Peso
            </h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <LineChart
                  data={chartData}
                  margin={{ top: 5, right: 16, left: -8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    axisLine={{ stroke: 'var(--border)' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={['dataMin - 10', 'dataMax + 10']}
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                    axisLine={false}
                    tickLine={false}
                    width={38}
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{
                      stroke: 'var(--primary)',
                      strokeWidth: 1,
                      strokeDasharray: '3 3',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="peso"
                    stroke="var(--primary)"
                    strokeWidth={2.5}
                    activeDot={{
                      r: 6,
                      strokeWidth: 2,
                      stroke: 'var(--card)',
                      fill: 'var(--primary)',
                    }}
                    dot={{
                      r: 3.5,
                      fill: 'var(--primary)',
                      stroke: 'var(--card)',
                      strokeWidth: 1.5,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ── Empty state ────────────────────────────────────────── */}
        {weighings.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="rounded-full bg-muted/50 p-4">
              <Scale className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                Nenhuma pesagem registrada
              </p>
              <p className="text-xs text-muted-foreground/70">
                Registre a primeira pesagem para começar a acompanhar a evolução.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialogOpen(true)}
              className="mt-1"
            >
              <PlusCircle className="h-3.5 w-3.5 mr-1.5" /> Primeira pesagem
            </Button>
          </div>
        )}

        {/* ── List ──────────────────────────────────────────────── */}
        {weighings.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              Registros
            </h3>
            <ResponsiveRecordList
              columns={columns}
              data={displayWeighings}
              keyExtractor={(w) => w.id ?? crypto.randomUUID()}
              actions={(w) => (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      aria-label="Excluir pesagem"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir pesagem?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Esta ação não pode ser desfeita.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={() => w.id && handleDelete(w.id)}
                      >
                        Excluir
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            />
            {weighings.length > 10 && !showAll && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-muted-foreground hover:text-foreground"
                onClick={() => setShowAll(true)}
              >
                Ver todos ({weighings.length} registros)
              </Button>
            )}
          </div>
        )}
      </CardContent>

      <AlertDialog
        open={variationPrompt !== null}
        onOpenChange={(open) => {
          if (!open) setVariationPrompt(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Variação de peso incomum</AlertDialogTitle>
            <AlertDialogDescription>
              {variationPrompt
                ? `A variação registrada (${variationPrompt.previous}kg → ${variationPrompt.next}kg) está fora do esperado. Deseja confirmar mesmo assim?`
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setVariationPrompt(null);
                void persistWeighing();
              }}
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

// ── Stat Tile ──────────────────────────────────────────────────────────────

function StatTile({
  icon,
  label,
  value,
  unit,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div className="rounded-lg bg-muted/40 p-3 sm:p-4">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-primary/10 text-primary shrink-0">
          {icon}
        </div>
        <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted-foreground truncate">
          {label}
        </span>
      </div>
      <p className="text-lg sm:text-xl font-extrabold tabular-nums tracking-tight leading-tight truncate">
        {value}
        {unit && (
          <span className="ml-1 text-xs font-normal text-muted-foreground">
            {unit}
          </span>
        )}
      </p>
    </div>
  );
}
