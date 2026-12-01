import { PencilLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  createRestaurantChange,
  TooManyRestaurantChangesError,
} from './api/restaurantChanges';
import type { Restaurant } from './api/restaurants';
import { TextSuggestionDialog } from './TextSuggestionDialog';

// The button in the details panel, and the dialog where the visitor says
// what is wrong with the restaurant or what changed.
export function SuggestChange({ restaurant }: { restaurant: Restaurant }) {
  return (
    <TextSuggestionDialog
      trigger={
        <Button type="button" variant="link" size="sm" className="h-auto p-0">
          Sugerir alteração
          <PencilLine aria-hidden="true" />
        </Button>
      }
      title="Sugerir alteração"
      description={`Algo mudou ou está errado em ${restaurant.name}? Conte o que é: telefone, horário, endereço ou se fechou.`}
      fieldLabel="O que mudou"
      send={(text) => createRestaurantChange(restaurant.id, text)}
      successMessage="Obrigado! Sua sugestão de alteração foi enviada e será revisada."
      failureMessage={(reason) =>
        reason instanceof TooManyRestaurantChangesError
          ? 'Você já enviou muitas alterações. Tente novamente mais tarde.'
          : 'Não foi possível enviar a alteração. Tente novamente.'
      }
    />
  );
}
