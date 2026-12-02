// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster } from '@/components/ui/sonner';
import {
  createRestaurantChange,
  TooManyRestaurantChangesError,
} from './api/restaurantChanges';
import type { Restaurant } from './api/restaurants';
import { SuggestChange } from './SuggestChange';

vi.mock('./api/restaurantChanges', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./api/restaurantChanges')>()),
  createRestaurantChange: vi.fn(),
}));

const restaurant: Restaurant = {
  id: '6a2e5bcb-a4ae-4450-b16d-38e999a29c59',
  name: 'Mandarina',
  description: null,
  type: 'fully_vegan',
  address: 'Rua das Flores, 100',
  neighborhood: 'Centro',
  latitude: -27.661458,
  longitude: -48.499222,
  phone: null,
  website: null,
  instagram: null,
  openingHours: null,
};

function open() {
  render(
    <>
      <SuggestChange restaurant={restaurant} />
      <Toaster />
    </>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Sugerir alteração' }));
}

beforeEach(() => {
  vi.mocked(createRestaurantChange).mockReset();
});

afterEach(() => {
  cleanup();
});

describe('SuggestChange', () => {
  it('sends the text for this restaurant and closes the dialog', async () => {
    vi.mocked(createRestaurantChange).mockResolvedValue();
    open();

    fireEvent.change(screen.getByLabelText('O que mudou'), {
      target: { value: '  Mudou o horário  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    await waitFor(() =>
      expect(
        screen.getByText(
          'Obrigado! Sua sugestão de alteração foi enviada e será revisada.',
        ),
      ).not.toBeNull(),
    );
    expect(createRestaurantChange).toHaveBeenCalledWith(
      restaurant.id,
      'Mudou o horário',
    );
    expect(
      screen.queryByRole('dialog', { name: 'Sugerir alteração' }),
    ).toBeNull();
  });

  it('says when the visitor sent too many changes', async () => {
    vi.mocked(createRestaurantChange).mockRejectedValue(
      new TooManyRestaurantChangesError(),
    );
    open();

    fireEvent.change(screen.getByLabelText('O que mudou'), {
      target: { value: 'Mudou o horário' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    await waitFor(() =>
      expect(
        screen.getByText(
          'Você já enviou muitas alterações. Tente novamente mais tarde.',
        ),
      ).not.toBeNull(),
    );
    expect(
      screen.getByRole('dialog', { name: 'Sugerir alteração' }),
    ).not.toBeNull();
  });
});
