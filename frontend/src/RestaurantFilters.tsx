import { useId, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import type { Neighborhood } from './api/neighborhoods';
import type { Restaurant, RestaurantType } from './api/restaurants';
import { RestaurantSearch } from './RestaurantSearch';
import { TYPE_LABELS } from './restaurantTypeLabels';
import { SuggestRestaurant } from './SuggestRestaurant';

// "Todos" is the absence of a type, so the buttons cover every filter value.
const TYPE_OPTIONS: { value: RestaurantType | undefined; label: string }[] = [
  { value: undefined, label: 'Todos' },
  { value: 'fully_vegan', label: TYPE_LABELS.fully_vegan },
  { value: 'vegan_options', label: TYPE_LABELS.vegan_options },
];

// The label above each filter, and the select itself, as tall as the
// search field.
const FILTER_LABEL =
  'flex min-w-0 flex-1 flex-col gap-1 text-[0.8125rem] font-semibold text-muted-foreground';
const FILTER_TITLE = 'text-[0.8125rem] font-semibold text-muted-foreground';
const FILTER_SELECT =
  'h-10 rounded-sm bg-card pl-2.5 text-base font-normal text-foreground md:text-base';

interface RestaurantFiltersProps {
  type: RestaurantType | undefined;
  neighborhood: string | undefined;
  name: string;
  // `null` while the list is loading or when it could not be loaded.
  neighborhoods: Neighborhood[] | null;
  openNow: boolean;
  // Every active filter, including the name and "open now", for the count on
  // the toggle button.
  activeCount: number;
  // The restaurants in the visible area after every filter, or `null` while
  // the list is loading or when it could not be loaded.
  resultCount: number | null;
  onTypeChange: (type: RestaurantType | undefined) => void;
  onNeighborhoodChange: (neighborhood: string | undefined) => void;
  onOpenNowChange: (openNow: boolean) => void;
  onClearFilters: () => void;
  onNameChange: (name: string) => void;
  onNameSubmit: () => void;
  onRestaurantSelect: (restaurant: Restaurant) => void;
}

export function RestaurantFilters({
  type,
  neighborhood,
  name,
  neighborhoods,
  openNow,
  activeCount,
  resultCount,
  onTypeChange,
  onNeighborhoodChange,
  onOpenNowChange,
  onClearFilters,
  onNameChange,
  onNameSubmit,
  onRestaurantSelect,
}: RestaurantFiltersProps) {
  // Type and neighborhood start hidden behind a toggle, so the header
  // covers as little of the map as possible.
  const [expanded, setExpanded] = useState(false);
  const moreFiltersId = useId();
  const typeTitleId = useId();
  const label = activeCount > 0 ? `Filtros (${activeCount})` : 'Filtros';
  const countText =
    resultCount === null
      ? null
      : resultCount === 1
        ? '1 restaurante nesta área'
        : `${resultCount} restaurantes nesta área`;

  return (
    <form
      className="flex flex-col gap-2"
      role="search"
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="flex items-end gap-2">
        <RestaurantSearch
          value={name}
          onChange={onNameChange}
          onSubmit={onNameSubmit}
          onSelect={onRestaurantSelect}
        />
        <Button
          type="button"
          size="icon-lg"
          className="relative hover:bg-secondary-foreground [&_svg:not([class*='size-'])]:size-5"
          aria-expanded={expanded}
          aria-controls={moreFiltersId}
          aria-label={label}
          title={label}
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal aria-hidden="true" />
          {/* How many filters are active, on the button's corner. */}
          {activeCount > 0 && (
            <Badge
              className="absolute -top-1.5 -right-1.5 h-[1.15rem] min-w-[1.15rem] border-2 border-card bg-ring px-1 text-secondary-foreground"
              aria-hidden="true"
            >
              {activeCount}
            </Badge>
          )}
        </Button>
        <SuggestRestaurant />
      </div>
      <div
        id={moreFiltersId}
        className={cn('flex flex-col gap-2', !expanded && 'hidden')}
      >
        <div
          role="group"
          aria-labelledby={typeTitleId}
          className="flex flex-col gap-1"
        >
          <span id={typeTitleId} className={FILTER_TITLE}>
            Filtros
          </span>
          <div className="flex flex-wrap gap-1.5">
            {TYPE_OPTIONS.map((option) => {
              const pressed = type === option.value;
              return (
                <Button
                  key={option.label}
                  type="button"
                  size="sm"
                  variant={pressed ? 'default' : 'outline'}
                  aria-pressed={pressed}
                  // Pressing the chosen type again goes back to "Todos".
                  onClick={() =>
                    onTypeChange(pressed ? undefined : option.value)
                  }
                >
                  {option.label}
                </Button>
              );
            })}
            <Button
              type="button"
              size="sm"
              variant={openNow ? 'default' : 'outline'}
              aria-pressed={openNow}
              onClick={() => onOpenNowChange(!openNow)}
            >
              Aberto
            </Button>
          </div>
        </div>
        <label className={FILTER_LABEL}>
          Bairro
          <NativeSelect
            wrapperClassName="w-full"
            className={FILTER_SELECT}
            value={neighborhood ?? ''}
            disabled={!neighborhoods}
            onChange={(event) =>
              onNeighborhoodChange(event.target.value || undefined)
            }
          >
            <NativeSelectOption value="">Todos os bairros</NativeSelectOption>
            {neighborhoods?.map(({ name }) => (
              <NativeSelectOption key={name} value={name}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
        <div className="flex items-center justify-between gap-2">
          {countText && (
            <p className="m-0 text-[0.8125rem] font-semibold text-muted-foreground">
              {countText}
            </p>
          )}
          {activeCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={onClearFilters}
            >
              Limpar filtros
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
