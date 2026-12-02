import { useCallback, useEffect, useState } from 'react';
import {
  fetchRestaurantChanges,
  type RestaurantChangeListItem,
} from '../api/restaurantChanges';

export type AdminChangesState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; changes: RestaurantChangeListItem[] };

// Every change, newest first. `reload` requests the list again, keeping the
// current one on screen until the new one arrives; a failed reload keeps it
// too.
export function useAdminChanges(): [AdminChangesState, () => void] {
  const [state, setState] = useState<AdminChangesState>({ status: 'loading' });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    fetchRestaurantChanges(controller.signal).then(
      (changes) => setState({ status: 'success', changes }),
      () => {
        if (controller.signal.aborted) return;
        setState((previous) =>
          previous.status === 'success' ? previous : { status: 'error' },
        );
      },
    );

    return () => controller.abort();
  }, [version]);

  return [state, reload];
}
