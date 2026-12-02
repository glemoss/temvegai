import { Button } from '@/components/ui/button';
import { createSuggestion, TooManySuggestionsError } from './api/suggestions';
import { TextSuggestionDialog } from './TextSuggestionDialog';

// Lucide's lightbulb, a little smaller and lower, with rays around it, as
// Lucide has no lit one. Same stroke as the other icons.
function LitLightbulbIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g transform="translate(2.4 4.2) scale(0.8)">
        <path
          vectorEffect="non-scaling-stroke"
          d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"
        />
        <path vectorEffect="non-scaling-stroke" d="M9 18h6" />
        <path vectorEffect="non-scaling-stroke" d="M10 22h4" />
      </g>
      <path d="M12 1.5v1.5" />
      <path d="m5.6 4.2 1.1 1.1" />
      <path d="m18.4 4.2-1.1 1.1" />
      <path d="M2.5 10.6h1.5" />
      <path d="M20 10.6h1.5" />
    </svg>
  );
}

// The "Sugerir" button next to the filters, and the dialog where the
// visitor writes the name or a link of a restaurant.
export function SuggestRestaurant() {
  return (
    <TextSuggestionDialog
      trigger={
        <Button
          type="button"
          size="icon-lg"
          className="hover:bg-secondary-foreground [&_svg:not([class*='size-'])]:size-5"
          aria-label="Sugerir restaurante"
          title="Sugerir restaurante"
        >
          <LitLightbulbIcon />
        </Button>
      }
      title="Sugerir restaurante"
      description="Conhece um lugar vegano ou com opções veganas em Florianópolis que não está no mapa? Conte o nome ou cole um link."
      fieldLabel="Nome ou link"
      send={createSuggestion}
      successMessage="Obrigado! Sua sugestão foi enviada e será revisada."
      failureMessage={(reason) =>
        reason instanceof TooManySuggestionsError
          ? 'Você já enviou muitas sugestões. Tente novamente mais tarde.'
          : 'Não foi possível enviar a sugestão. Tente novamente.'
      }
    />
  );
}
