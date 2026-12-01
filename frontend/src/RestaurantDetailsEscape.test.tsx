// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Restaurant } from './api/restaurants';
import { RestaurantDetails } from './RestaurantDetails';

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

afterEach(() => {
  cleanup();
});

describe('RestaurantDetails with the suggest-change dialog', () => {
  it('closes the panel on Esc', () => {
    const onClose = vi.fn();
    render(<RestaurantDetails restaurant={restaurant} onClose={onClose} />);

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps the panel open on Esc inside the dialog', () => {
    const onClose = vi.fn();
    render(<RestaurantDetails restaurant={restaurant} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sugerir alteração' }));

    fireEvent.keyDown(screen.getByLabelText('O que mudou'), { key: 'Escape' });

    expect(onClose).not.toHaveBeenCalled();
  });
});
