import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import {
  applyRestaurantChange,
  RestaurantChangeNotFoundError,
  RestaurantChangeStatusError,
  type RestaurantChangeListItem,
} from '../api/restaurantChanges';
import { UnauthenticatedError } from '../api/restaurants';
import { ChangeList } from './ChangeList';
import { RejectChangeDialog } from './RejectChangeDialog';
import { useAdminLayout } from './AdminLayout';

// The list of visitors' changes, loaded by the layout. Applying only records
// the change: the admin edits the restaurant by hand, from the restaurants
// module, before marking it.
export function ChangesPage() {
  const navigate = useNavigate();
  const { changes, reloadChanges } = useAdminLayout();
  const [rejecting, setRejecting] = useState<RestaurantChangeListItem | null>(
    null,
  );
  const [decidingId, setDecidingId] = useState<string | null>(null);

  function outdated() {
    toast.error(
      'Oops, essa alteração mudou enquanto isso. A lista foi atualizada.',
    );
    reloadChanges();
  }

  async function apply(change: RestaurantChangeListItem) {
    setDecidingId(change.id);
    try {
      await applyRestaurantChange(change.id);
      toast.success('Alteração marcada como aplicada.');
      reloadChanges();
    } catch (reason) {
      if (reason instanceof UnauthenticatedError) {
        navigate('/admin/login', { replace: true });
        return;
      }
      if (
        reason instanceof RestaurantChangeNotFoundError ||
        reason instanceof RestaurantChangeStatusError
      ) {
        outdated();
        return;
      }
      toast.error(
        'Não foi possível marcar a alteração. Tente novamente mais tarde.',
      );
    } finally {
      setDecidingId(null);
    }
  }

  return (
    <>
      <ChangeList
        state={changes}
        decidingId={decidingId}
        onApply={apply}
        onReject={setRejecting}
      />
      {rejecting && (
        <RejectChangeDialog
          change={rejecting}
          onClose={() => setRejecting(null)}
          onRejected={() => {
            setRejecting(null);
            toast.success('Alteração recusada.');
            reloadChanges();
          }}
          onOutdated={() => {
            setRejecting(null);
            outdated();
          }}
        />
      )}
    </>
  );
}
