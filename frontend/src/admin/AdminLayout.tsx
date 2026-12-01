import { Outlet, useOutletContext } from 'react-router';
import { Toaster } from '@/components/ui/sonner';
import type { Admin } from '../api/auth';
import { PwaNotices } from '../PwaNotices';
import { AdminHeader } from './AdminHeader';
import { AdminMenu } from './AdminMenu';
import { useAdminChanges, type AdminChangesState } from './useAdminChanges';
import {
  useAdminSuggestions,
  type AdminSuggestionsState,
} from './useAdminSuggestions';

interface AdminLayoutContext {
  suggestions: AdminSuggestionsState;
  reloadSuggestions: () => void;
  changes: AdminChangesState;
  reloadChanges: () => void;
}

// Every page of the panel: the header with the menu of modules on top, the
// open module below and the notices at the bottom. The suggestions and the
// changes are loaded here, so the counts on the menu follow what the modules
// do with them.
export function AdminLayout({ admin }: { admin: Admin }) {
  const [suggestions, reloadSuggestions] = useAdminSuggestions();
  const [changes, reloadChanges] = useAdminChanges();

  return (
    <main className="min-h-full bg-secondary px-4 py-6">
      <AdminHeader admin={admin}>
        <AdminMenu suggestions={suggestions} changes={changes} />
      </AdminHeader>
      <div className="mx-auto mt-6 max-w-240">
        <Outlet
          context={{
            suggestions,
            reloadSuggestions,
            changes,
            reloadChanges,
          }}
        />
      </div>
      <Toaster closeButton />
      <PwaNotices />
    </main>
  );
}

// For the modules opened below the header.
export function useAdminLayout(): AdminLayoutContext {
  return useOutletContext<AdminLayoutContext>();
}
