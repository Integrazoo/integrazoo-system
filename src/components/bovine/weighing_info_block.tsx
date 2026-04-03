'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar as CalendarIcon, PlusCircle, BarChart3, LineChart as LineChartIcon, Save, XCircle, TrendingUp, Scale, Hash } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Bovine } from '@/lib/models/bovine';
import { Weighing } from '@/lib/models/wheaning';

type NewWeighingData = {
  date: Date | undefined;
  weightKG: number | '';
}

type WeighingHistoryBlockProps = {
  bovineData: Bovine;
  initialWeighingData: Weighing[] | null;
  onSave: (data: Exclude<Weighing, 'id' | 'createdAt' | 'updatedAt' | 'bovineEarTag' | 'bovineUserId'>) => Promise<void>;
};

export default function WeighingHistoryBlock({ bovineData, initialWeighingData, onSave }: WeighingHistoryBlockProps) {
  const [weighings, setWeighings] = useState<Weighing[]>([]);
  const [newWeighingData, setNewWeighingData] = useState<NewWeighingData>({ date: new Date(), weightKG: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialWeighingData) {
      const sortedData = [...initialWeighingData].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      setWeighings(sortedData);
    } else {
      setWeighings([]);
    }
  }, [initialWeighingData]);

  const handleSave = async (close: () => void) => {
    if (!newWeighingData.date || !newWeighingData.weightKG) {
      setError('A data e o peso são obrigatórios.');
      return;
    }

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

      setWeighings(prev =>
        [...prev, newWeighingForState].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      );

      handleCancel();
      close(); 
    } catch (apiError) {
      console.error("Falha ao salvar a pesagem:", apiError);
      setError("Não foi possível salvar a pesagem. Tente novamente.");
    }
  };

  const handleCancel = () => {
    setNewWeighingData({ date: new Date(), weightKG: '' });
    setError('');
  }

  const chartData = useMemo(() => {
    return weighings.map(w => ({
      date: format(new Date(w.date), 'dd/MM/yy'),
      "Peso (kg)": Number(w.weightKG),
    }));
  }, [weighings]);

  const recentWeighings = useMemo(() => {
    return [...weighings].reverse().slice(0, 5);
  }, [weighings]);

  const stats = useMemo(() => {
    if (weighings.length < 2) return null;
    const sorted = [...weighings].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const days = differenceInDays(new Date(last.date), new Date(first.date));
    if (days === 0) return null;
    const gmd = (Number(last.weightKG) - Number(first.weightKG)) / days;
    const totalGain = Number(last.weightKG) - Number(first.weightKG);
    return { gmd: gmd.toFixed(3), totalGain, count: weighings.length };
  }, [weighings]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            Histórico de Pesagem
          </CardTitle>
          <CardDescription>Evolução do peso e registros de pesagem do animal.</CardDescription>
        </div>

        {/* DialogTrigger for the button */}
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="default">
              <PlusCircle className="h-4 w-4 mr-2" /> Adicionar Pesagem
            </Button>
          </DialogTrigger>

          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                 Pesagem do bovino de brinco {bovineData.earTag}
              </DialogTitle>
              <DialogDescription>
                Insira a data e o peso do animal.
              </DialogDescription>
            </DialogHeader>

            {error && <p className="text-sm text-red-500">{error}</p>}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4">
              <div className="space-y-2 md:col-span-2 w-full">
                <Label>Data da Pesagem</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn("w-full justify-start text-left font-normal", !newWeighingData.date && "text-muted-foreground")}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {newWeighingData.date ? format(newWeighingData.date, "PPP", { locale: ptBR }) : <span>Escolha uma data</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={newWeighingData.date}
                      onSelect={(date) => setNewWeighingData({ ...newWeighingData, date: date ?? undefined })}
                      autoFocus
                      disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2 md:col-span-1">
                <Label htmlFor="weightKG">Peso (kg)</Label>
                <Input
                  id="weightKG"
                  type="number"
                  placeholder='Ex: 120'
                  value={newWeighingData.weightKG}
                  onChange={e => setNewWeighingData({
                    ...newWeighingData,
                    weightKG: e.target.value === '' ? '' : Number(e.target.value)
                  })}
                />
              </div>
            </div>

            <DialogFooter className="flex justify-end gap-2">
              <DialogTrigger asChild>
                <Button variant="outline" onClick={handleCancel}>
                  <XCircle className="h-4 w-4 mr-1" /> Cancelar
                </Button>
              </DialogTrigger>
              <DialogTrigger asChild>
                <Button onClick={(e) => {
                  e.preventDefault();
                  handleSave(() => { });
                }} className="bg-green-600 hover:bg-green-700">
                  <Save className="h-4 w-4 mr-1" /> Salvar
                </Button>
              </DialogTrigger>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent className="space-y-6">
        {stats && (
          <div className="grid grid-cols-3 gap-3 rounded-xl bg-muted/40 border p-4">
            <div className="space-y-0.5">
              <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <TrendingUp className="h-3.5 w-3.5" /> GMD
              </p>
              <p className="text-lg font-bold">{stats.gmd} <span className="text-sm font-normal text-muted-foreground">kg/dia</span></p>
            </div>
            <div className="space-y-0.5">
              <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <Scale className="h-3.5 w-3.5" /> Ganho Total
              </p>
              <p className="text-lg font-bold">{stats.totalGain > 0 ? '+' : ''}{stats.totalGain} <span className="text-sm font-normal text-muted-foreground">kg</span></p>
            </div>
            <div className="space-y-0.5">
              <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <Hash className="h-3.5 w-3.5" /> Pesagens
              </p>
              <p className="text-lg font-bold">{stats.count}</p>
            </div>
          </div>
        )}

        {weighings.length > 1 ? (
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <LineChartIcon className="h-5 w-5 text-muted-foreground" />
              Gráfico de Evolução do Peso
            </h3>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis domain={['dataMin - 10', 'dataMax + 10']} />
                  <Tooltip formatter={(value: number) => [`${value.toFixed(2)} kg`, "Peso"]} />
                  <Legend />
                  <Line type="monotone" dataKey="Peso (kg)" stroke="#20764a" activeDot={{ r: 8 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          weighings.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhum registro de pesagem encontrado.</p>
        )}

        {weighings.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Registros Recentes</h3>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Peso</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentWeighings.map((weighing) => (
                    <TableRow key={weighing.id}>
                      <TableCell>{format(new Date(weighing.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</TableCell>
                      <TableCell className="text-right font-medium">{weighing.weightKG} kg</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
