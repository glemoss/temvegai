// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RestaurantFilters } from './RestaurantFilters';

vi.mock('./useRestaurantSuggestions', () => ({
  useRestaurantSuggestions: () => ({ status: 'idle' }),
}));

function renderFilters(
  overrides: Partial<Parameters<typeof RestaurantFilters>[0]> = {},
) {
  const handlers = {
    onTypeChange: vi.fn(),
    onNeighborhoodChange: vi.fn(),
    onOpenNowChange: vi.fn(),
    onClearFilters: vi.fn(),
    onNameChange: vi.fn(),
    onNameSubmit: vi.fn(),
    onRestaurantSelect: vi.fn(),
  };
  render(
    <RestaurantFilters
      type={undefined}
      neighborhood={undefined}
      name=""
      neighborhoods={[]}
      openNow={false}
      activeCount={0}
      resultCount={null}
      {...handlers}
      {...overrides}
    />,
  );
  return handlers;
}

afterEach(() => {
  cleanup();
});

describe('RestaurantFilters', () => {
  it('sends the chosen type, and goes back to every type when it is pressed again', () => {
    const { onTypeChange } = renderFilters({ type: 'fully_vegan' });

    fireEvent.click(screen.getByRole('button', { name: 'Opções veganas' }));
    expect(onTypeChange).toHaveBeenLastCalledWith('vegan_options');

    fireEvent.click(screen.getByRole('button', { name: '100% vegano' }));
    expect(onTypeChange).toHaveBeenLastCalledWith(undefined);
  });

  it('marks the type that is chosen as pressed', () => {
    renderFilters({ type: 'vegan_options' });

    expect(
      screen
        .getByRole('button', { name: 'Opções veganas' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      screen
        .getByRole('button', { name: 'Todos' })
        .getAttribute('aria-pressed'),
    ).toBe('false');
  });

  it('toggles the open-now filter', () => {
    const { onOpenNowChange } = renderFilters({ openNow: false });

    fireEvent.click(screen.getByRole('button', { name: 'Aberto' }));

    expect(onOpenNowChange).toHaveBeenCalledWith(true);
  });

  it('counts the restaurants in the area, in the singular and the plural', () => {
    const { rerender } = render(
      <RestaurantFilters
        type={undefined}
        neighborhood={undefined}
        name=""
        neighborhoods={[]}
        openNow={false}
        activeCount={0}
        resultCount={1}
        onTypeChange={vi.fn()}
        onNeighborhoodChange={vi.fn()}
        onOpenNowChange={vi.fn()}
        onClearFilters={vi.fn()}
        onNameChange={vi.fn()}
        onNameSubmit={vi.fn()}
        onRestaurantSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('1 restaurante nesta área')).toBeTruthy();

    rerender(
      <RestaurantFilters
        type={undefined}
        neighborhood={undefined}
        name=""
        neighborhoods={[]}
        openNow={false}
        activeCount={0}
        resultCount={5}
        onTypeChange={vi.fn()}
        onNeighborhoodChange={vi.fn()}
        onOpenNowChange={vi.fn()}
        onClearFilters={vi.fn()}
        onNameChange={vi.fn()}
        onNameSubmit={vi.fn()}
        onRestaurantSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('5 restaurantes nesta área')).toBeTruthy();
  });

  it('shows no count while the list is not loaded', () => {
    renderFilters({ resultCount: null });

    expect(screen.queryByText(/nesta área/)).toBeNull();
  });

  it('offers to clear the filters only when some are active', () => {
    const { onClearFilters } = renderFilters({ activeCount: 2 });

    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(onClearFilters).toHaveBeenCalledOnce();

    cleanup();
    renderFilters({ activeCount: 0 });
    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).toBeNull();
  });

  it('shows the number of active filters on the toggle, including open now', () => {
    renderFilters({ activeCount: 3 });

    expect(screen.getByRole('button', { name: 'Filtros (3)' })).toBeTruthy();
  });
});
