import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface DeleteDisposalAlertProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting: boolean;
  earTag?: string | null;
}

export function DeleteDisposalAlert({ isOpen, onClose, onConfirm, isDeleting, earTag }: DeleteDisposalAlertProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir este registro de saída?</AlertDialogTitle>
          <AlertDialogDescription>
            {earTag ? (
              <>
                A saída do brinco{" "}
                <span className="font-semibold tabular-nums text-foreground">{earTag}</span>{" "}
                será removida permanentemente. Essa ação não pode ser desfeita.
              </>
            ) : (
              "Esta ação não pode ser desfeita. O registro de saída será removido permanentemente do sistema."
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onClose} disabled={isDeleting}>
            Cancelar
          </AlertDialogCancel>
          {/* Usamos um Button customizado para mostrar o estado de loading */}
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Excluindo…
              </>
            ) : (
              "Excluir saída"
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}