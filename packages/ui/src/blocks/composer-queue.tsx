import {
  createComposerDraft,
  useComposerActions,
  useComposerAvailability,
} from "@erbium-ui/react/composer";
import type {
  ComposerMessage,
  ComposerQueue as Queue,
  ComposerQueueItem,
  ComposerUpload,
} from "@erbium-ui/react/composer";
import { useSyncExternalStore } from "react";
import type { ComponentProps } from "react";

import { Button } from "#components/button";
import { Icon } from "#components/icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "#components/item";
import { Spinner } from "#components/spinner";

const queueLabels = {
  list: "Queued prompts",
  paused: "Queue paused",
  resume: "Resume",
  retry: "Retry",
  sendNow: "Send now",
  moveUp: "Move up",
  edit: "Edit",
  remove: "Remove",
};

type ComposerQueueLabels = typeof queueLabels;

type ComposerQueueProps<Data, Result> = Omit<
  ComponentProps<typeof ItemGroup>,
  "children"
> & {
  queue: Queue<ComposerMessage<Data, Result>>;
  /**
   * Interrupts the reply for one prompt, which is first in line by then. Without it, prompts
   * wait for their turn.
   */
  onSendNow?: () => void;
  /**
   * Gives back the files of a prompt that is edited, from the results its message carries.
   * Without it, a prompt with uploads can only be removed.
   */
  readUploads?: (
    message: ComposerMessage<Data, Result>
  ) => readonly ComposerUpload[];
  labels?: Partial<ComposerQueueLabels>;
};

const hasUploads = (message: ComposerMessage<unknown>) =>
  message.attachments.some(({ result }) => result !== null);

const QueuedPrompt = <Data, Result>({
  item,
  first,
  queue,
  onSendNow,
  readUploads,
  labels,
}: Pick<
  ComposerQueueProps<Data, Result>,
  "queue" | "onSendNow" | "readUploads"
> & {
  item: ComposerQueueItem<ComposerMessage<Data, Result>>;
  first: boolean;
  labels: ComposerQueueLabels;
}) => {
  const { load } = useComposerActions();
  // Editing takes the place of the draft, so it waits until there is none.
  const vacant = useComposerAvailability() === "empty";
  const { id, message, status, reason } = item;
  const editable = readUploads !== undefined || !hasUploads(message);

  if (status === "sending") {
    return (
      <Item size="xs" aria-busy>
        <ItemContent>
          <ItemTitle>{message.markdown}</ItemTitle>
        </ItemContent>
        <Spinner />
      </Item>
    );
  }

  return (
    <Item size="xs">
      <ItemContent>
        <ItemTitle>{message.markdown}</ItemTitle>
        {status === "failed" && (
          <ItemDescription role="alert" className="text-error">
            {reason}
          </ItemDescription>
        )}
      </ItemContent>
      <ItemActions>
        {status === "failed" && (
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              queue.retry(id);
              queue.resume();
            }}
          >
            {labels.retry}
          </Button>
        )}
        {status === "waiting" && onSendNow && (
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              queue.move(id, 0);
              queue.resume();
              onSendNow();
            }}
          >
            {labels.sendNow}
          </Button>
        )}
        {!first && (
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={labels.moveUp}
            onClick={() => {
              const { items } = queue.getSnapshot();
              queue.move(id, items.findIndex((other) => other.id === id) - 1);
            }}
          >
            <Icon name="chevron-up" />
          </Button>
        )}
        {editable && (
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={labels.edit}
            disabled={!vacant}
            onClick={() => {
              const draft = createComposerDraft(message.document);

              if (load(draft, readUploads?.(message))) {
                queue.take(id);
              }
            }}
          >
            <Icon name="pencil" />
          </Button>
        )}
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={labels.remove}
          onClick={() => {
            queue.take(id);
          }}
        >
          <Icon name="x" />
        </Button>
      </ItemActions>
    </Item>
  );
};

/**
 * The prompts waiting for a reply to finish, in the order they go out. Render it above the frame,
 * inside the root, so a prompt can go back into the draft to be edited.
 */
const ComposerQueue = <Data, Result>({
  queue,
  onSendNow,
  readUploads,
  labels,
  ...props
}: ComposerQueueProps<Data, Result>) => {
  const { items, paused } = useSyncExternalStore(
    queue.subscribe,
    queue.getSnapshot,
    queue.getSnapshot
  );

  const text = { ...queueLabels, ...labels };

  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-label={text.list}>
      <ItemGroup {...props}>
        {/* A failed prompt says why nothing goes out by itself. */}
        {paused && items[0]?.status !== "failed" && (
          <Item size="xs">
            <ItemContent>
              <ItemDescription>{text.paused}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  queue.resume();
                }}
              >
                {text.resume}
              </Button>
            </ItemActions>
          </Item>
        )}
        {items.map((item, index) => (
          <QueuedPrompt
            key={item.id}
            item={item}
            first={index === 0}
            queue={queue}
            onSendNow={onSendNow}
            readUploads={readUploads}
            labels={text}
          />
        ))}
      </ItemGroup>
    </section>
  );
};

export { ComposerQueue };
