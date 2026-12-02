// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyRestaurantChange,
  rejectRestaurantChange,
  type RestaurantChangeListItem,
} from '../api/restaurantChanges';
import { ChangesPage } from './ChangesPage';

const reloadChanges = vi.fn();
let changes: RestaurantChangeListItem[] = [];

vi.mock('../api/restaurantChanges', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/restaurantChanges')>()),
  applyRestaurantChange: vi.fn(),
  rejectRestaurantChange: vi.fn(),
}));
vi.mock('./AdminLayout', () => ({
  useAdminLayout: () => ({
    changes: { status: 'success', changes },
    reloadChanges,
  }),
}));

function change(
  id: string,
  text: string,
  status: RestaurantChangeListItem['status'],
): RestaurantChangeListItem {
  return {
    id,
    restaurantId: '6a2e5bcb-a4ae-4450-b16d-38e999a29c59',
    restaurantName: 'Mandarina',
    text,
    status,
    createdAt: '2026-11-10T12:00:00.000Z',
    updatedAt: '2026-11-10T12:00:00.000Z',
  };
}

function renderPage() {
  render(
    <MemoryRouter>
      <ChangesPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  reloadChanges.mockReset();
  vi.mocked(applyRestaurantChange).mockReset();
  vi.mocked(rejectRestaurantChange).mockReset();
  changes = [
    change('1', 'Mudou o horário', 'pending'),
    change('2', 'Fechou', 'applied'),
  ];
});

afterEach(() => {
  cleanup();
});

describe('ChangesPage', () => {
  it('offers the edit, apply and reject actions only for pending changes', () => {
    renderPage();

    expect(
      screen
        .getByRole('link', { name: 'Editar Mandarina' })
        .getAttribute('href'),
    ).toBe('/admin/restaurants/6a2e5bcb-a4ae-4450-b16d-38e999a29c59/edit');
    expect(
      screen.getByRole('button', {
        name: 'Marcar como aplicada: Mudou o horário',
      }),
    ).not.toBeNull();
    expect(screen.getByText('Aplicada')).not.toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Marcar como aplicada: Fechou' }),
    ).toBeNull();
  });

  it('marks a change as applied and reloads the list', async () => {
    vi.mocked(applyRestaurantChange).mockResolvedValue({
      ...changes[0]!,
      status: 'applied',
    });
    renderPage();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Marcar como aplicada: Mudou o horário',
      }),
    );

    await waitFor(() => expect(reloadChanges).toHaveBeenCalledOnce());
    expect(applyRestaurantChange).toHaveBeenCalledWith('1');
  });

  it('asks before rejecting, then rejects and reloads the list', async () => {
    vi.mocked(rejectRestaurantChange).mockResolvedValue({
      ...changes[0]!,
      status: 'rejected',
    });
    renderPage();

    fireEvent.click(
      screen.getByRole('button', { name: 'Recusar: Mudou o horário' }),
    );
    expect(screen.getByText('Recusar alteração?')).not.toBeNull();
    expect(rejectRestaurantChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Recusar' }));

    await waitFor(() => expect(reloadChanges).toHaveBeenCalledOnce());
    expect(rejectRestaurantChange).toHaveBeenCalledWith('1');
  });
});
