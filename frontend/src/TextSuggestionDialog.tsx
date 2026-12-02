import {
  useId,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

// The most the API accepts.
const MAX_LENGTH = 300;

interface TextSuggestionDialogProps {
  // The element that opens the dialog.
  trigger: ReactElement;
  title: string;
  description: ReactNode;
  fieldLabel: string;
  // Sends the text the visitor wrote; throws when it fails.
  send: (text: string) => Promise<void>;
  successMessage: string;
  failureMessage: (reason: unknown) => string;
}

// A dialog with one text field and a counter, for a visitor to send a
// suggestion. While it is on its way the dialog cannot be closed, so the
// visitor sees how it ended.
export function TextSuggestionDialog({
  trigger,
  title,
  description,
  fieldLabel,
  send,
  successMessage,
  failureMessage,
}: TextSuggestionDialogProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const fieldId = useId();
  const counterId = useId();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      await send(text.trim());
      toast.success(successMessage);
      setText('');
      setOpen(false);
    } catch (reason) {
      toast.error(failureMessage(reason));
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!sending) setOpen(value);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form className="grid gap-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-secondary-foreground">
              {title}
            </DialogTitle>
            <DialogDescription className="text-base">
              {description}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            <label htmlFor={fieldId} className="font-semibold">
              {fieldLabel}
            </label>
            <Textarea
              id={fieldId}
              className="min-h-24 text-base md:text-base"
              value={text}
              maxLength={MAX_LENGTH}
              disabled={sending}
              aria-describedby={counterId}
              onChange={(event) => setText(event.target.value)}
            />
            <p
              id={counterId}
              className="m-0 text-right text-sm text-muted-foreground"
            >
              {text.length}/{MAX_LENGTH}
            </p>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={sending}
              >
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" size="lg" disabled={sending || !text.trim()}>
              {sending ? 'Enviando…' : 'Enviar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
