import { Check, SquarePen, X } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type {
  RestaurantChangeListItem,
  RestaurantChangeStatus,
} from '../api/restaurantChanges';
import type { AdminChangesState } from './useAdminChanges';

const STATUS_LABELS: Record<RestaurantChangeStatus, string> = {
  pending: 'Na fila',
  applied: 'Aplicada',
  rejected: 'Recusada',
};

const STATUS_VARIANTS: Record<
  RestaurantChangeStatus,
  'default' | 'secondary' | 'outline'
> = {
  pending: 'default',
  applied: 'outline',
  rejected: 'outline',
};

interface ChangeListProps {
  state: AdminChangesState;
  // The change being decided, while the API answers.
  decidingId: string | null;
  onApply: (change: RestaurantChangeListItem) => void;
  onReject: (change: RestaurantChangeListItem) => void;
}

export function ChangeList(props: ChangeListProps) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="changes-title">
      <h2
        id="changes-title"
        className="text-xl font-bold text-secondary-foreground"
      >
        Alterações
      </h2>
      <ChangeTable {...props} />
    </section>
  );
}

function ChangeTable({
  state,
  decidingId,
  onApply,
  onReject,
}: ChangeListProps) {
  if (state.status === 'loading') {
    return <p role="status">Carregando alterações…</p>;
  }

  if (state.status === 'error') {
    return (
      <p role="alert" className="font-semibold text-destructive">
        Não foi possível carregar as alterações. Tente novamente mais tarde.
      </p>
    );
  }

  if (state.changes.length === 0) {
    return <p role="status">Nenhuma alteração recebida.</p>;
  }

  return (
    <div className="overflow-hidden rounded-lg bg-card shadow-(--shadow)">
      <Table className="text-base">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead
              scope="col"
              className="px-4 text-sm text-muted-foreground"
            >
              Status
            </TableHead>
            <TableHead
              scope="col"
              className="px-4 text-sm text-muted-foreground"
            >
              Restaurante
            </TableHead>
            <TableHead
              scope="col"
              className="px-4 text-sm text-muted-foreground"
            >
              Alteração
            </TableHead>
            <TableHead scope="col" className="w-0 px-2">
              <span className="sr-only">Ações</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {state.changes.map((change) => {
            const pending = change.status === 'pending';
            return (
              <TableRow key={change.id}>
                <TableCell className="px-4 py-3">
                  <Badge variant={STATUS_VARIANTS[change.status]}>
                    {STATUS_LABELS[change.status]}
                  </Badge>
                </TableCell>
                <TableCell className="px-4 py-3 whitespace-normal">
                  {change.restaurantName}
                </TableCell>
                {/* The visitor's text may be a long link. */}
                <TableCell className="max-w-80 px-4 py-3 whitespace-normal wrap-anywhere">
                  {change.text}
                </TableCell>
                <TableCell className="px-2 py-1 text-right whitespace-nowrap">
                  {pending && (
                    <>
                      <Button
                        asChild
                        variant="ghost"
                        size="icon-lg"
                        className="text-muted-foreground"
                      >
                        <Link
                          to={`/admin/restaurants/${change.restaurantId}/edit`}
                          aria-label={`Editar ${change.restaurantName}`}
                          title="Editar restaurante"
                        >
                          <SquarePen className="size-5" />
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-lg"
                        className="text-muted-foreground"
                        aria-label={`Marcar como aplicada: ${change.text}`}
                        title="Marcar como aplicada"
                        disabled={decidingId === change.id}
                        onClick={() => onApply(change)}
                      >
                        <Check className="size-5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-lg"
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Recusar: ${change.text}`}
                        title="Recusar"
                        onClick={() => onReject(change)}
                      >
                        <X className="size-5" />
                      </Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
