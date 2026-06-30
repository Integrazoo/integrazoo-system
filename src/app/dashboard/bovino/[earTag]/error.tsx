'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

export default function BovineDetailError({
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
    <div className="flex h-full w-full items-center justify-center p-6">
      <EmptyState
        className="max-w-md w-full"
        icon={AlertCircle}
        title="Algo deu errado"
        description="Não foi possível carregar os dados deste animal. Tente novamente ou volte para o rebanho."
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button onClick={() => reset()}>Tentar novamente</Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard?pagina=rebanho">Voltar ao rebanho</Link>
            </Button>
          </div>
        }
      />
    </div>
  );
}
