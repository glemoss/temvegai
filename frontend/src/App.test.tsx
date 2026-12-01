// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import type { Neighborhood } from './api/neighborhoods';
import type { Restaurant } from './api/restaurants';
import { useNeighborhoods } from './useNeighborhoods';
import { useRestaurantSuggestions } from './useRestaurantSuggestions';
import { useRestaurants } from './useRestaurants';

// The map handed to the components that read the visible area and move the
// map, with the area of the initial view.
const fakeMap = vi.hoisted(() => ({
  getBounds: () => ({
    getSouth: () => -27.7,
    getNorth: () => -27.5,
    getWest: () => -48.6,
    getEast: () => -48.4,
  }),
  fitBounds: vi.fn(),
  setView: vi.fn(),
  // A 400 by 800 map at the top of the page.
  getSize: () => ({ x: 400, y: 800 }),
  getContainer: () => ({ getBoundingClientRect: () => ({ top: 0 }) }),
  latLngToContainerPoint: vi.fn(() => ({ x: 200, y: 400 })),
  panBy: vi.fn(),
  getZoom: vi.fn(() => 12),
  // Every location projects to the same point, and unprojecting gives the
  // point back, so the tests see where the map's center was moved.
  project: vi.fn(() => ({
    add: ([x, y]: [number, number]) => ({ x: 1000 + x, y: 2000 + y }),
  })),
  unproject: ({ x, y }: { x: number; y: number }) => [x, y],
}));

// Leaflet needs a real browser to lay out the map, so the map components
// are replaced by plain elements that expose the props they receive. Each
// marker is a button that triggers its click handler, and each icon keeps
// its options so the marker can expose its class.
vi.mock('leaflet', () => ({
  divIcon: (options: { className: string }) => options,
}));
// MapLibre needs WebGL, which the tests don't have; CartoBasemap.test.tsx
// covers the basemap itself.
vi.mock('./CartoBasemap', () => ({
  CartoBasemap: () => <div data-testid="basemap" />,
}));
// The location button, as a plain button and its message; its own test
// covers the Leaflet control.
vi.mock('./UserLocationControl', () => ({
  UserLocationControl: (props: { status: string; onLocate: () => void }) => (
    <button type="button" data-status={props.status} onClick={props.onLocate}>
      Minha localização
    </button>
  ),
}));
vi.mock('react-leaflet', () => ({
  useMap: () => fakeMap,
  useMapEvents: () => fakeMap,
  MapContainer: (props: {
    center: [number, number];
    zoom: number;
    children: ReactNode;
  }) => (
    <div
      data-testid="map"
      data-center={props.center.join(',')}
      data-zoom={props.zoom}
    >
      {props.children}
    </div>
  ),
  ZoomControl: () => null,
  Circle: (props: { center: [number, number]; radius: number }) => (
    <div
      data-testid="user-accuracy"
      data-center={props.center.join(',')}
      data-radius={props.radius}
    />
  ),
  CircleMarker: (props: { center: [number, number] }) => (
    <div data-testid="user-location" data-center={props.center.join(',')} />
  ),
  Marker: (props: {
    position: [number, number];
    icon: { className: string };
    zIndexOffset: number;
    title: string;
    eventHandlers: { click: () => void };
  }) => (
    <button
      type="button"
      data-testid="marker"
      data-position={props.position.join(',')}
      data-class={props.icon.className}
      data-z-index-offset={props.zIndexOffset}
      onClick={props.eventHandlers.click}
    >
      {props.title}
    </button>
  ),
}));

// Each test sets the state the hooks return instead of making a request.
vi.mock('./useRestaurants', () => ({ useRestaurants: vi.fn() }));
vi.mock('./useNeighborhoods', () => ({ useNeighborhoods: vi.fn() }));
vi.mock('./useRestaurantSuggestions', () => ({
  useRestaurantSuggestions: vi.fn(),
}));

const neighborhoods: Neighborhood[] = [
  {
    name: 'Campeche',
    bounds: { minLat: -27.68, maxLat: -27.66, minLng: -48.5, maxLng: -48.48 },
  },
  {
    name: 'Centro',
    bounds: { minLat: -27.6, maxLat: -27.59, minLng: -48.56, maxLng: -48.54 },
  },
];

const restaurants: Restaurant[] = [
  {
    id: '6a2e5bcb-a4ae-4450-b16d-38e999a29c59',
    name: 'Mandarina',
    description: null,
    type: 'fully_vegan',
    address: 'Rua das Flores, 100',
    neighborhood: 'Campeche',
    latitude: -27.661458,
    longitude: -48.499222,
    phone: null,
    website: null,
    instagram: null,
    openingHours: null,
  },
  {
    id: 'b3f1c0de-7d8e-4f5a-9c2b-1e0a3d4c5b6f',
    name: 'Girassol',
    description: null,
    type: 'vegan_options',
    address: 'Rua Tenente Silveira, 20',
    neighborhood: 'Centro',
    latitude: -27.5969,
    longitude: -48.5495,
    phone: null,
    website: null,
    instagram: null,
    openingHours: null,
  },
];

beforeEach(() => {
  vi.mocked(useRestaurants).mockReturnValue({ status: 'loading' });
  vi.mocked(useNeighborhoods).mockReturnValue({
    status: 'success',
    neighborhoods,
  });
  vi.mocked(useRestaurantSuggestions).mockReturnValue({ status: 'idle' });
  fakeMap.fitBounds.mockClear();
  fakeMap.setView.mockClear();
});

afterEach(() => {
  cleanup();
});

describe('App', () => {
  it('shows the project logo as the title', () => {
    render(<App />);

    const title = screen.getByRole('heading', {
      level: 1,
      name: 'Tem Veg Aí?',
    });
    expect(title.querySelector('img')).not.toBeNull();
  });

  it('centers the map on Florianópolis', () => {
    const html = renderToString(<App />);

    expect(html).toContain('data-center="-27.5954,-48.548"');
    expect(html).toContain('data-zoom="12"');
  });

  it('draws the CARTO basemap under the markers', () => {
    const html = renderToString(<App />);

    expect(html).toContain('data-testid="basemap"');
  });

  it('shows a loading message and no markers while loading', () => {
    const html = renderToString(<App />);

    expect(html).toContain('Carregando restaurantes…');
    expect(html).not.toContain('data-testid="marker"');
  });

  it('shows an error message and keeps the map when loading fails', () => {
    vi.mocked(useRestaurants).mockReturnValue({ status: 'error' });

    const html = renderToString(<App />);

    expect(html).toContain('Não foi possível carregar os restaurantes.');
    expect(html).toContain('data-testid="map"');
    expect(html).not.toContain('data-testid="marker"');
  });

  it('shows one marker per restaurant at its coordinates', () => {
    vi.mocked(useRestaurants).mockReturnValue({
      status: 'success',
      restaurants,
    });

    const html = renderToString(<App />);

    expect(html).toContain('data-position="-27.661458,-48.499222"');
    expect(html).toContain('data-position="-27.5969,-48.5495"');
    expect(html).not.toContain('Carregando restaurantes…');
    expect(html).not.toContain('Não foi possível');
  });
});

describe('App restaurant details', () => {
  beforeEach(() => {
    vi.mocked(useRestaurants).mockReturnValue({
      status: 'success',
      restaurants,
    });
  });

  it('shows no panel before a marker is clicked', () => {
    render(<App />);

    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('opens the panel of the clicked restaurant', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));

    const panel = screen.getByRole('complementary', { name: 'Mandarina' });
    expect(panel.textContent).toContain('Rua das Flores, 100 — Campeche');
  });

  it('switches the panel when another marker is clicked', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));
    fireEvent.click(screen.getByRole('button', { name: 'Girassol' }));

    expect(screen.getAllByRole('complementary')).toHaveLength(1);
    const panel = screen.getByRole('complementary', { name: 'Girassol' });
    expect(panel.textContent).toContain('Rua Tenente Silveira, 20 — Centro');
  });

  it('closes the panel with the close button', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('closes the panel with the Escape key', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('moves the focus into the panel when it opens', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));

    expect(document.activeElement).toBe(
      screen.getByRole('complementary', { name: 'Mandarina' }),
    );
  });

  it('gives the focus back to the marker when the panel closes', () => {
    render(<App />);

    const marker = screen.getByRole('button', { name: 'Mandarina' });
    marker.focus();
    fireEvent.click(marker);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(document.activeElement).toBe(marker);
  });

  it('keeps the panel open when the restaurant leaves the results', () => {
    const { rerender } = render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));
    vi.mocked(useRestaurants).mockReturnValue({
      status: 'success',
      restaurants: [restaurants[1]],
    });
    rerender(<App />);

    expect(screen.queryByRole('button', { name: 'Mandarina' })).toBeNull();
    expect(
      screen.getByRole('complementary', { name: 'Mandarina' }),
    ).toBeDefined();
  });

  it('opens the panel again after closing it', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));

    expect(
      screen.getByRole('complementary', { name: 'Mandarina' }),
    ).toBeDefined();
  });
});

describe('App selected marker', () => {
  beforeEach(() => {
    vi.mocked(useRestaurants).mockReturnValue({
      status: 'success',
      restaurants,
    });
    vi.mocked(useRestaurantSuggestions).mockReturnValue({
      status: 'success',
      restaurants: [restaurants[1]!],
    });
  });

  function isHighlighted(name: string) {
    const marker = screen.getByRole('button', { name });
    const highlighted = marker.dataset.class?.includes('pin-marker-selected');
    // A highlighted pin is always in front of the others.
    expect(Number(marker.dataset.zIndexOffset) > 0).toBe(highlighted);
    return highlighted;
  }

  it('highlights no marker before a restaurant is selected', () => {
    render(<App />);

    expect(isHighlighted('Mandarina')).toBe(false);
    expect(isHighlighted('Girassol')).toBe(false);
  });

  it('highlights the clicked marker', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));

    expect(isHighlighted('Mandarina')).toBe(true);
    expect(isHighlighted('Girassol')).toBe(false);
  });

  it('moves the highlight when another marker is clicked', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));
    fireEvent.click(screen.getByRole('button', { name: 'Girassol' }));

    expect(isHighlighted('Mandarina')).toBe(false);
    expect(isHighlighted('Girassol')).toBe(true);
  });

  it('highlights the marker of the restaurant chosen in the search', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'gira' },
    });
    fireEvent.click(screen.getByRole('option', { name: /Girassol/ }));

    expect(isHighlighted('Girassol')).toBe(true);
    expect(isHighlighted('Mandarina')).toBe(false);
  });

  it('removes the highlight when the panel closes', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(isHighlighted('Mandarina')).toBe(false);
  });
});

describe('App filters', () => {
  beforeEach(() => {
    vi.mocked(useRestaurants).mockReturnValue({
      status: 'success',
      restaurants,
    });
  });

  function lastFilters() {
    return vi.mocked(useRestaurants).mock.lastCall?.[0];
  }

  it('requests only the restaurants in the visible area of the map', () => {
    render(<App />);

    expect(lastFilters()).toEqual({
      type: undefined,
      neighborhood: undefined,
      name: '',
      bounds: { minLat: -27.7, maxLat: -27.5, minLng: -48.6, maxLng: -48.4 },
    });
  });

  it('filters by type', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Opções veganas' }));

    expect(lastFilters()?.type).toBe('vegan_options');

    // Pressing the chosen type again goes back to every type.
    fireEvent.click(screen.getByRole('button', { name: 'Opções veganas' }));

    expect(lastFilters()?.type).toBeUndefined();
  });

  it('lists the neighborhoods from the API', () => {
    render(<App />);

    const options = screen
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(options).toEqual(
      expect.arrayContaining(['Todos os bairros', 'Campeche', 'Centro']),
    );
  });

  it('filters by neighborhood and moves the map to it', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Bairro'), {
      target: { value: 'Campeche' },
    });

    expect(lastFilters()?.neighborhood).toBe('Campeche');
    expect(fakeMap.fitBounds).toHaveBeenCalledWith(
      [
        [-27.68, -48.5],
        [-27.66, -48.48],
      ],
      expect.objectContaining({ maxZoom: 16 }),
    );
  });

  it('does not move the map before a neighborhood is selected', () => {
    render(<App />);

    expect(fakeMap.fitBounds).not.toHaveBeenCalled();
    expect(fakeMap.setView).not.toHaveBeenCalled();
  });

  it('moves the map back to the initial view when all neighborhoods are selected again', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Bairro'), {
      target: { value: 'Campeche' },
    });
    fireEvent.change(screen.getByLabelText('Bairro'), {
      target: { value: '' },
    });

    expect(lastFilters()?.neighborhood).toBeUndefined();
    expect(fakeMap.fitBounds).toHaveBeenCalledTimes(1);
    expect(fakeMap.setView).toHaveBeenCalledWith([-27.5954, -48.548], 12, {
      animate: true,
    });
  });

  it('disables the neighborhood filter when the neighborhoods fail to load', () => {
    vi.mocked(useNeighborhoods).mockReturnValue({ status: 'error' });

    render(<App />);

    expect(screen.getByLabelText<HTMLSelectElement>('Bairro').disabled).toBe(
      true,
    );
  });

  it('shows how many of the collapsible filters are active', () => {
    render(<App />);

    const toggle = screen.getByRole('button', { name: 'Filtros' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole('button', { name: '100% vegano' }));

    expect(
      screen
        .getByRole('button', { name: 'Filtros (1)' })
        .getAttribute('aria-expanded'),
    ).toBe('true');
  });

  it('shows only the restaurants open now, and clears that filter', () => {
    // Monday at 12h in Florianópolis (UTC-3).
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-07T15:00:00Z'));
    try {
      const hours = (intervals: { opens: string; closes: string }[]) => ({
        monday: intervals,
        tuesday: intervals,
        wednesday: intervals,
        thursday: intervals,
        friday: intervals,
        saturday: intervals,
        sunday: intervals,
      });
      const base = restaurants[0];
      vi.mocked(useRestaurants).mockReturnValue({
        status: 'success',
        restaurants: [
          {
            ...base,
            name: 'Aberta',
            openingHours: hours([{ opens: '11:00', closes: '14:00' }]),
          },
          {
            ...base,
            id: 'fechada',
            name: 'Fechada',
            openingHours: hours([{ opens: '18:00', closes: '23:00' }]),
          },
          { ...base, id: 'sem-horario', name: 'Sem horário' },
        ],
      });

      render(<App />);
      expect(screen.getAllByTestId('marker')).toHaveLength(3);

      fireEvent.click(screen.getByRole('button', { name: 'Filtros' }));
      fireEvent.click(screen.getByRole('button', { name: 'Aberto' }));

      expect(
        screen.getAllByTestId('marker').map((marker) => marker.textContent),
      ).toEqual(['Aberta']);
      expect(screen.getByRole('button', { name: 'Filtros (1)' })).toBeTruthy();
      expect(screen.getByText('1 restaurante nesta área')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));

      expect(screen.getAllByTestId('marker')).toHaveLength(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('filters the map by name only after Enter', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'mandarina' },
    });

    expect(lastFilters()?.name).toBe('');

    fireEvent.keyDown(screen.getByLabelText('Nome'), { key: 'Enter' });

    expect(lastFilters()?.name).toBe('mandarina');
  });

  it('removes the name filter when the field is cleared', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'mandarina' },
    });
    fireEvent.keyDown(screen.getByLabelText('Nome'), { key: 'Enter' });
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: '' },
    });

    expect(lastFilters()?.name).toBe('');
  });
});

describe('App search suggestions', () => {
  beforeEach(() => {
    vi.mocked(useRestaurants).mockReturnValue({
      status: 'success',
      restaurants,
    });
    vi.mocked(useRestaurantSuggestions).mockReturnValue({
      status: 'success',
      restaurants: [restaurants[1]!],
    });
  });

  function lastFilters() {
    return vi.mocked(useRestaurants).mock.lastCall?.[0];
  }

  it('moves the map to the chosen restaurant and opens its panel', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'gira' },
    });
    fireEvent.click(screen.getByRole('option', { name: /Girassol/ }));

    expect(fakeMap.fitBounds).toHaveBeenCalledWith(
      [
        [-27.5969, -48.5495],
        [-27.5969, -48.5495],
      ],
      expect.objectContaining({ maxZoom: 16 }),
    );
    expect(screen.getByRole('heading', { name: 'Girassol' })).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Nome').value).toBe(
      'Girassol',
    );
  });

  it('removes an older name filter when a suggestion is chosen', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'mandarina' },
    });
    fireEvent.keyDown(screen.getByLabelText('Nome'), { key: 'Enter' });
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'gira' },
    });
    fireEvent.keyDown(screen.getByLabelText('Nome'), { key: 'ArrowDown' });
    fireEvent.keyDown(screen.getByLabelText('Nome'), { key: 'Enter' });

    expect(lastFilters()?.name).toBe('');
    expect(screen.getByRole('heading', { name: 'Girassol' })).toBeTruthy();
  });

  it('moves the map again when the same restaurant is chosen again', () => {
    render(<App />);

    for (let i = 0; i < 2; i++) {
      fireEvent.change(screen.getByLabelText('Nome'), {
        target: { value: 'gira' },
      });
      fireEvent.click(screen.getByRole('option', { name: /Girassol/ }));
    }

    expect(fakeMap.fitBounds).toHaveBeenCalledTimes(2);
  });

  function chooseGirassol() {
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'gira' },
    });
    fireEvent.click(screen.getByRole('option', { name: /Girassol/ }));
  }

  it('moves the map back to the initial view when the field is cleared', () => {
    render(<App />);

    chooseGirassol();
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: '' },
    });

    expect(fakeMap.setView).toHaveBeenCalledWith([-27.5954, -48.548], 12, {
      animate: true,
    });
  });

  it('moves the map back to the selected neighborhood when the field is cleared', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Bairro'), {
      target: { value: 'Campeche' },
    });
    chooseGirassol();
    fakeMap.fitBounds.mockClear();
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: '' },
    });

    expect(fakeMap.fitBounds).toHaveBeenCalledWith(
      [
        [-27.68, -48.5],
        [-27.66, -48.48],
      ],
      expect.objectContaining({ maxZoom: 16 }),
    );
    expect(fakeMap.setView).not.toHaveBeenCalled();
  });

  it('moves the map to a neighborhood selected after a suggestion', () => {
    render(<App />);

    chooseGirassol();
    fireEvent.change(screen.getByLabelText('Bairro'), {
      target: { value: 'Campeche' },
    });

    expect(fakeMap.fitBounds).toHaveBeenLastCalledWith(
      [
        [-27.68, -48.5],
        [-27.66, -48.48],
      ],
      expect.objectContaining({ maxZoom: 16 }),
    );
  });

  it('does not move the map when the field is cleared without a chosen restaurant', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'gira' },
    });
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: '' },
    });

    expect(fakeMap.setView).not.toHaveBeenCalled();
  });
});

describe('App empty state', () => {
  beforeEach(() => {
    vi.mocked(useRestaurants).mockReturnValue({
      status: 'success',
      restaurants: [],
    });
  });

  function lastFilters() {
    return vi.mocked(useRestaurants).mock.lastCall?.[0];
  }

  it('suggests zooming out when there are no restaurants and no filters', () => {
    render(<App />);

    expect(screen.getByRole('status').textContent).toContain(
      'Nenhum restaurante nesta área. Afaste o mapa para ver mais.',
    );
    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).toBeNull();
  });

  it('offers to clear the filters when they leave no restaurants', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '100% vegano' }));
    fireEvent.change(screen.getByLabelText('Bairro'), {
      target: { value: 'Campeche' },
    });
    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'mandarina' },
    });

    expect(screen.getByRole('status').textContent).toContain(
      'Nenhum restaurante nesta área com esses filtros.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));

    expect(
      screen
        .getByRole('button', { name: '100% vegano' })
        .getAttribute('aria-pressed'),
    ).toBe('false');
    expect(screen.getByLabelText<HTMLSelectElement>('Bairro').value).toBe('');
    expect(screen.getByLabelText<HTMLInputElement>('Nome').value).toBe('');
    expect(lastFilters()?.type).toBeUndefined();
    expect(lastFilters()?.neighborhood).toBeUndefined();
  });

  it('does not show the empty message while loading or after an error', () => {
    vi.mocked(useRestaurants).mockReturnValue({ status: 'error' });

    render(<App />);

    expect(screen.getByRole('status').textContent).not.toContain(
      'Nenhum restaurante',
    );
  });
});

// jsdom lays nothing out, so the header ends at the top of the map. On
// narrow screens the visible area is the 400 by 320 space above the panel,
// which starts at 40% of the 800px map, with its middle at (200, 160). On
// wide screens it is the 16px left of the 24rem (384px) panel, with its
// middle at (8, 400).
describe('App on narrow screens', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(width < 40rem)',
    }));
    vi.mocked(useRestaurants).mockReturnValue({
      status: 'success',
      restaurants,
    });
    vi.mocked(useRestaurantSuggestions).mockReturnValue({
      status: 'success',
      restaurants: [restaurants[1]!],
    });
    fakeMap.panBy.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('puts the chosen restaurant in the middle of the area above the panel', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'gira' },
    });
    fireEvent.click(screen.getByRole('option', { name: /Girassol/ }));

    expect(fakeMap.fitBounds).toHaveBeenCalledWith(
      [
        [-27.5969, -48.5495],
        [-27.5969, -48.5495],
      ],
      expect.objectContaining({
        maxZoom: 16,
        paddingTopLeft: [0, 0],
        paddingBottomRight: [0, 480],
      }),
    );
  });

  it('keeps a neighborhood in the middle of the map', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Bairro'), {
      target: { value: 'Campeche' },
    });

    expect(fakeMap.fitBounds).toHaveBeenCalledWith(
      expect.anything(),
      expect.not.objectContaining({ paddingBottomRight: expect.anything() }),
    );
  });

  it('moves a clicked pin that the panel would cover up to the middle of the area above it', () => {
    fakeMap.latLngToContainerPoint.mockReturnValue({ x: 200, y: 600 });
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));

    expect(fakeMap.panBy).toHaveBeenCalledWith([0, 440], { animate: true });
    expect(screen.getByRole('heading', { name: 'Mandarina' })).toBeTruthy();
  });

  it('also moves a clicked pin that is already above the panel', () => {
    fakeMap.latLngToContainerPoint.mockReturnValue({ x: 150, y: 250 });
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));

    expect(fakeMap.panBy).toHaveBeenCalledWith([-50, 90], { animate: true });
  });
});

describe('App on wide screens', () => {
  beforeEach(() => {
    vi.mocked(useRestaurants).mockReturnValue({
      status: 'success',
      restaurants,
    });
    vi.mocked(useRestaurantSuggestions).mockReturnValue({
      status: 'success',
      restaurants: [restaurants[1]!],
    });
    fakeMap.panBy.mockClear();
  });

  it('puts the chosen restaurant in the middle of the area left of the panel', () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText('Nome'), {
      target: { value: 'gira' },
    });
    fireEvent.click(screen.getByRole('option', { name: /Girassol/ }));

    expect(fakeMap.fitBounds).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        maxZoom: 16,
        paddingTopLeft: [0, 0],
        paddingBottomRight: [384, 0],
      }),
    );
  });

  it('moves a clicked pin to the middle of the area left of the panel', () => {
    fakeMap.latLngToContainerPoint.mockReturnValue({ x: 200, y: 600 });
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));

    expect(fakeMap.panBy).toHaveBeenCalledWith([192, 200], { animate: true });
  });
});

describe('App visitor location', () => {
  // The position callback of the last watchPosition call.
  let report: (latitude: number, longitude: number, accuracy: number) => void;
  const watchPosition = vi.fn((success: PositionCallback) => {
    report = (latitude, longitude, accuracy) =>
      act(() =>
        success({
          coords: { latitude, longitude, accuracy },
        } as GeolocationPosition),
      );
    return 1;
  });

  beforeEach(() => {
    vi.stubGlobal('navigator', {
      geolocation: { watchPosition, clearWatch: vi.fn() },
    });
    vi.mocked(useRestaurants).mockReturnValue({
      status: 'success',
      restaurants,
    });
    watchPosition.mockClear();
    fakeMap.getZoom.mockReturnValue(12);
    fakeMap.project.mockClear();
  });

  // Unmounted first, since unmounting stops watching the location.
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  function locate() {
    fireEvent.click(screen.getByRole('button', { name: 'Minha localização' }));
  }

  it('asks for the location only when the button is clicked', () => {
    render(<App />);

    expect(watchPosition).not.toHaveBeenCalled();
    expect(screen.queryByTestId('user-location')).toBeNull();

    locate();

    expect(watchPosition).toHaveBeenCalledOnce();
  });

  it('shows the location with its accuracy and moves the map to it', () => {
    render(<App />);

    locate();
    report(-27.6, -48.52, 25);

    expect(
      screen.getByTestId('user-location').getAttribute('data-center'),
    ).toBe('-27.6,-48.52');
    expect(
      screen.getByTestId('user-accuracy').getAttribute('data-radius'),
    ).toBe('25');
    expect(fakeMap.project).toHaveBeenCalledWith([-27.6, -48.52], 16);
    // Without the panel, the visible area is the whole map.
    expect(fakeMap.setView).toHaveBeenCalledWith([1000, 2000], 16, {
      animate: true,
    });
  });

  it('keeps a zoom already closer than the street', () => {
    fakeMap.getZoom.mockReturnValue(18);
    render(<App />);

    locate();
    report(-27.6, -48.52, 25);

    expect(fakeMap.setView).toHaveBeenCalledWith([1000, 2000], 18, {
      animate: true,
    });
  });

  it('follows the visitor without moving the map again', () => {
    render(<App />);

    locate();
    report(-27.6, -48.52, 25);
    report(-27.61, -48.53, 10);

    expect(
      screen.getByTestId('user-location').getAttribute('data-center'),
    ).toBe('-27.61,-48.53');
    expect(fakeMap.setView).toHaveBeenCalledOnce();
  });

  it('moves the map back to the location when the button is clicked again', () => {
    render(<App />);

    locate();
    report(-27.6, -48.52, 25);
    report(-27.61, -48.53, 10);
    locate();

    expect(watchPosition).toHaveBeenCalledOnce();
    expect(fakeMap.setView).toHaveBeenCalledTimes(2);
    expect(fakeMap.project).toHaveBeenLastCalledWith([-27.61, -48.53], 16);
  });

  it('puts the location in the middle of the area left of an open panel', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Mandarina' }));

    locate();
    report(-27.6, -48.52, 25);

    // The visible area is 16px wide: its middle is 192px left of the map's.
    expect(fakeMap.setView).toHaveBeenCalledWith([1192, 2000], 16, {
      animate: true,
    });
  });
});
