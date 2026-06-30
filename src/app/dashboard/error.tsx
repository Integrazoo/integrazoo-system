'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex h-full w-full items-center justify-center px-4 py-8 sm:py-12">
      <Card className="w-full max-w-md border-border text-center shadow-sm">
        <CardHeader className="justify-items-center gap-3">
          <div className="grid size-12 place-items-center rounded-full bg-primary-light text-primary">
            <AlertTriangle className="size-6" aria-hidden />
          </div>
          <CardTitle className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-tight text-ink">
            Não foi possível carregar esta seção
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-[15px] text-muted-foreground">
            Houve uma falha ao abrir esta parte do painel. Seus registros estão
            seguros. Tente novamente — se persistir, recarregue a página.
          </p>
          <Button
            onClick={() => reset()}
            size="lg"
            className="h-11 w-full text-base hover:bg-primary-dark"
          >
            Tentar novamente
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
