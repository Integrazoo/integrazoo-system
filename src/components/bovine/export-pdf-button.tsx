'use client';

import { useCallback, useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Bovine } from '@/lib/models/bovine';
import { Weighing } from '@/lib/models/wheaning';
import { healthEventZodSchema } from '@/lib/models/health_event';
import { reproductiveEventZodSchema } from '@/lib/models/reproductive_event';
import { exportBovinePDF } from '@/lib/export-bovine-pdf';

interface UseBovineExportArgs {
  bovine: Bovine;
  weighings: Weighing[];
  reproStats: any;
}

export function useBovineExport({
  bovine,
  weighings,
  reproStats,
}: UseBovineExportArgs) {
  const [loading, setLoading] = useState(false);

  const exportPDF = useCallback(async () => {
    setLoading(true);
    try {
      const [healthRes, reproRes] = await Promise.all([
        fetch(
          `/api/bovinos/saude?earTag=${encodeURIComponent(bovine.earTag)}&limit=500`,
        ),
        bovine.sex === 'fêmea'
          ? fetch(
              `/api/bovinos/reproductive-event?earTag=${encodeURIComponent(bovine.earTag)}&limit=500`,
            )
          : Promise.resolve(null),
      ]);

      if (!healthRes.ok)
        throw new Error('Não foi possível buscar eventos de saúde.');

      const healthJson = await healthRes.json();
      const healthEvents = z
        .array(healthEventZodSchema)
        .parse(healthJson.data ?? healthJson);

      let reproductiveEvents: z.infer<typeof reproductiveEventZodSchema>[] = [];
      if (reproRes && reproRes.ok) {
        const reproJson = await reproRes.json();
        reproductiveEvents = z
          .array(reproductiveEventZodSchema)
          .parse(reproJson.data ?? reproJson);
      }

      exportBovinePDF({
        bovine,
        weighings,
        healthEvents,
        reproductiveEvents,
        reproStats,
      });
      toast.success('PDF exportado com sucesso!');
    } catch (err) {
      console.error(err);
      toast.error('Erro ao gerar PDF. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [bovine, weighings, reproStats]);

  return { exportPDF, loading };
}

interface ExportPDFButtonProps extends UseBovineExportArgs {
  className?: string;
}

export function ExportPDFButton({
  bovine,
  weighings,
  reproStats,
  className,
}: ExportPDFButtonProps) {
  const { exportPDF, loading } = useBovineExport({
    bovine,
    weighings,
    reproStats,
  });

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={exportPDF}
      disabled={loading}
      className={className ?? 'gap-2 shrink-0'}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <FileDown className="h-4 w-4" />
      )}
      {loading ? 'Gerando PDF…' : 'Exportar PDF'}
    </Button>
  );
}
