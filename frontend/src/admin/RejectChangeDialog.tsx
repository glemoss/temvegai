import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  rejectRestaurantChange,
  RestaurantChangeNotFoundError,
  RestaurantChangeStatusError,
  type RestaurantChangeListItem,
} from '../api/restaurantChanges';
import { UnauthenticatedError } from '../api/restaurants';

interface RejectChangeDialogProps {
  change: RestaurantChangeListItem;
  onClose: () => void;
  onRejected: () => void;
  // Removed or decided before the confirmation.
  onOutdated: () => void;
}

// Asks before rejecting. While the rejection is on its way the dialog cannot
// be closed, so the admin sees how it ended.
export function RejectChangeDialog({
  change,
  onClose,
  onRejected,
  onOutdated,
}: RejectChangeDialogProps) {
  const navigate = useNavigate();
  const [rejecting, setRejecting] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setRejecting(true);
    setFailed(false);
    try {
      await rejectRestaurantChange(change.id);
      onRejected();
    } catch (reason) {
      if (reason instanceof UnauthenticatedError) {
        navigate('/admin/login', { replace: true });
        return;
      }
      if (
        reason instanceof RestaurantChangeNotFoundError ||
        reason instanceof RestaurantChangeStatusError
      ) {
        onOutdated();
        return;
      }
      setRejecting(false);
      setFailed(true);
    }
  }

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !rejecting) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl font-bold text-secondary-foreground">
            Recusar alteração?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-base wrap-anywhere">
            “{change.text}” será recusada e não poderá mais ser aplicada.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <p role="alert" className="font-semibold text-destructive empty:hidden">
          {failed &&
            'Não foi possível recusar a alteração. Tente novamente mais tarde.'}
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel size="lg" disabled={rejecting}>
            Cancelar
          </AlertDialogCancel>
          {/* A plain button rather than AlertDialogAction, which would
            close the dialog before the API answers. */}
          <Button
            type="button"
            variant="destructive"
            size="lg"
            disabled={rejecting}
            onClick={confirm}
          >
            {rejecting ? 'Recusando…' : 'Recusar'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
