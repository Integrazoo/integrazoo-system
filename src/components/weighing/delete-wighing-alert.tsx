import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"

interface DeleteWeighingAlertProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    isDeleting: boolean;
    earTag?: string | null;
    weightKG?: number | null;
}

export function DeleteWeighingAlert({ isOpen, onClose, onConfirm, isDeleting, earTag, weightKG }: DeleteWeighingAlertProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir esta pesagem?</AlertDialogTitle>
          <AlertDialogDescription>
            {earTag ? (
              <>
                A pesagem do brinco{" "}
                <span className="font-semibold tabular-nums text-foreground">{earTag}</span>
                {weightKG != null && (
                  <>
                    {" "}(<span className="font-semibold tabular-nums text-foreground">{weightKG} kg</span>)
                  </>
                )}{" "}
                será removida permanentemente. Essa ação não pode ser desfeita.
              </>
            ) : (
              "Essa ação não pode ser desfeita. O registro de pesagem será excluído permanentemente."
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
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
              "Excluir pesagem"
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
