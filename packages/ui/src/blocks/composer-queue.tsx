import {
  createComposerDraft,
  createComposerStash,
  useComposerActions,
  useComposerAvailability,
  useComposerRootSession,
} from "@erbium-ui/react/composer";
import type {
  ComposerMessage,
  ComposerQueueItem,
  ComposerQueueView,
  ComposerStash,
  ComposerUpload,
} from "@erbium-ui/react/composer";
import type { RegisterableHotkeyChord } from "@tanstack/react-hotkeys";
import { useSyncExternalStore } from "react";
import type { ComponentProps, KeyboardEvent, ReactNode } from "react";
import { flushSync } from "react-dom";

import { Button, ButtonShortcut } from "#components/button";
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
import { mainChord, useComposerShortcut } from "#lib/use-composer-shortcut";
import type { ComposerShortcut } from "#lib/use-composer-shortcut";

const queueLabels = {
  list: "Queued prompts",
  paused: "Queue paused",
  resume: "Resume",
  retry: "Retry",
  steer: "Steer",
  steering: "Steering",
  sendNow: "Send now",
  moveUp: "Move up",
  edit: "Edit",
  remove: "Remove",
};

type ComposerQueueLabels = typeof queueLabels;

interface ComposerQueueShortcuts {
  /** In an empty draft, takes the last prompt back to edit it. ArrowUp by default. */
  edit: ComposerShortcut;
  /**
   * Gives the draft to the reply that is running, or the first prompt when there is no draft.
   * Mod+Enter by default, and Mod+Shift+Enter for a composer that sends with Mod+Enter.
   */
  now: ComposerShortcut;
}

const queueShortcuts: ComposerQueueShortcuts = {
  edit: "ArrowUp",
  now: ["Mod+Enter", "Mod+Shift+Enter"],
};

type ComposerQueueProps<Data, Result> = Omit<
  ComponentProps<typeof ItemGroup>,
  "children"
> & {
  /** The root session's queue by default. Pass it to type the messages `detail` and `onEdit` get. */
  queue?: ComposerQueueView<ComposerMessage<Data, Result>>;
  /**
   * Gives back the files of a prompt that is edited, from the results its message carries.
   * Without it, a prompt with uploads can only be removed.
   */
  readUploads?: (
    message: ComposerMessage<Data, Result>
  ) => readonly ComposerUpload[];
  /**
   * Called when a prompt goes back into the composer, to give its settings back from
   * `message.data`, such as the model it was written for.
   */
  onEdit?: (message: ComposerMessage<Data, Result>) => void;
  /** What a prompt goes out with, shown under its text, such as its model or machine. */
  detail?: (message: ComposerMessage<Data, Result>) => ReactNode;
  /**
   * Where unsent text goes while a prompt is edited. Without it, or with a draft set aside
   * already, editing needs an empty draft.
   */
  stash?: ComposerStash;
  /** Changes a shortcut, or turns it off with `null`. */
  shortcuts?: Partial<ComposerQueueShortcuts>;
  labels?: Partial<ComposerQueueLabels>;
};

// Stands in for the stash of a queue without one.
const noStash = createComposerStash();

const hasUploads = (message: ComposerMessage<unknown>) =>
  message.attachments.some(({ result }) => result !== null);

const isLocked = ({ status }: Pick<ComposerQueueItem<unknown>, "status">) =>
  status === "sending" || status === "steering";

type Listed<Data, Result> = ComposerQueueView<ComposerMessage<Data, Result>>;

/** What can be done with a queued prompt, by its buttons and from the draft. */
const useQueueActions = <Data, Result>({
  queue,
  onEdit,
  readUploads,
  stash,
}: Pick<
  ComposerQueueProps<Data, Result>,
  "onEdit" | "readUploads" | "stash"
> & { queue: Listed<Data, Result> }) => {
  type Prompt = ComposerQueueItem<ComposerMessage<Data, Result>>;

  const session = useComposerRootSession();
  const { exchange } = useComposerActions();
  const vacant = useComposerAvailability() === "empty";

  const stashed = useSyncExternalStore(
    (stash ?? noStash).subscribe,
    (stash ?? noStash).getSnapshot,
    noStash.getSnapshot
  );

  // The stash holds one draft, which another never pushes out.
  const canHold = stash !== undefined && stashed === null;

  return {
    vacant,
    /** Whether a prompt can take the draft's place without losing it. */
    editable: vacant || canHold,
    canEdit: ({ message }: Prompt) =>
      readUploads !== undefined || !hasUploads(message),
    /** Editing takes the place of the draft, which is set aside where it can be. */
    edit: ({ id, message }: Prompt) => {
      const uploads = readUploads?.(message) ?? [];
      const draft = createComposerDraft(message.document);
      const exchanged = vacant || canHold ? exchange({ draft, uploads }) : null;

      if (!exchanged) {
        return;
      }

      queue.take(id);
      onEdit?.(message);

      if (exchanged.held) {
        stash?.set(exchanged.held);
      }
    },
    /** What sending a prompt now does to the reply, or `null` while there is none. */
    nowKind: session?.now ?? null,
    now: ({ id }: Prompt) => {
      session?.sendNow(id);
    },
    move: (id: string, by: number) => {
      const { items } = queue.getSnapshot();
      queue.move(id, items.findIndex((item) => item.id === id) + by);
    },
  };
};

type QueueActions<Data, Result> = ReturnType<
  typeof useQueueActions<Data, Result>
>;

const QueuedPrompt = <Data, Result>({
  item,
  first,
  detail,
  queue,
  actions,
  nowLabel,
  nowShortcut,
  labels,
}: {
  queue: Listed<Data, Result>;
  item: ComposerQueueItem<ComposerMessage<Data, Result>>;
  first: boolean;
  detail: ReactNode;
  actions: QueueActions<Data, Result>;
  nowLabel: string;
  /** Shown on the prompt the shortcut would act on. */
  nowShortcut: RegisterableHotkeyChord | null;
  labels: ComposerQueueLabels;
}) => {
  const { focus } = useComposerActions();
  const { id, message, status, reason } = item;

  if (isLocked(item)) {
    return (
      <Item size="xs" aria-busy>
        <ItemContent>
          <ItemTitle dir="auto">{message.markdown}</ItemTitle>
          {status === "steering" && (
            <ItemDescription>{labels.steering}</ItemDescription>
          )}
        </ItemContent>
        <Spinner />
      </Item>
    );
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const { key, altKey, target } = event;

    if (altKey && (key === "ArrowUp" || key === "ArrowDown")) {
      event.preventDefault();
      // In one step, so the row keeps the focus it would lose by moving.
      flushSync(() => {
        actions.move(id, key === "ArrowUp" ? -1 : 1);
      });

      if (target instanceof HTMLElement && target.isConnected) {
        target.focus();
      }
    } else if (key === "Delete" || key === "Backspace") {
      event.preventDefault();
      queue.take(id);
      focus();
    }
  };

  return (
    <Item size="xs" onKeyDown={onKeyDown}>
      <ItemContent>
        <ItemTitle dir="auto">{message.markdown}</ItemTitle>
        {detail !== undefined && <ItemDescription>{detail}</ItemDescription>}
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
        {status === "waiting" && actions.nowKind !== null && (
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              actions.now(item);
            }}
          >
            {nowLabel}
            {nowShortcut !== null && <ButtonShortcut hotkey={nowShortcut} />}
          </Button>
        )}
        {!first && (
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={labels.moveUp}
            aria-keyshortcuts="Alt+ArrowUp"
            onClick={() => {
              actions.move(id, -1);
            }}
          >
            <Icon name="chevron-up" />
          </Button>
        )}
        {actions.canEdit(item) && (
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={labels.edit}
            disabled={!actions.editable}
            onClick={() => {
              actions.edit(item);
            }}
          >
            <Icon name="pencil" />
          </Button>
        )}
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={labels.remove}
          aria-keyshortcuts="Delete"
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
 * inside the root, so a prompt can go back into the draft to be edited. It also gives the draft
 * its shortcuts for the queue, so keep it mounted while the queue is empty.
 */
const ComposerQueue = <Data, Result>({
  queue: given,
  onEdit,
  detail,
  readUploads,
  stash,
  shortcuts,
  labels,
  ...props
}: ComposerQueueProps<Data, Result>) => {
  const own = useComposerRootSession()?.queue;
  // SAFETY: the root's messages. Without `queue`, `detail` and `onEdit` get `unknown` data.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above.
  const queue = given ?? (own as Listed<Data, Result> | null | undefined);

  if (!queue) {
    throw new Error(
      "Composer.Queue needs a `queue`, or a session with one on Composer.Root."
    );
  }

  const { items, paused } = useSyncExternalStore(
    queue.subscribe,
    queue.getSnapshot,
    queue.getSnapshot
  );

  const { submit } = useComposerActions();
  const text = { ...queueLabels, ...labels };
  const keys = { ...queueShortcuts, ...shortcuts };

  const actions = useQueueActions({
    queue,
    onEdit,
    readUploads,
    stash,
  });

  const { vacant, now, nowKind } = actions;
  const next = items.find((item) => item.status === "waiting");

  useComposerShortcut(keys.edit, () => {
    const last = items.findLast((item) => !isLocked(item));

    // One that cannot be edited is recalled as text, never passed over for an older one.
    if (!vacant || !last || !actions.canEdit(last)) {
      return false;
    }

    actions.edit(last);

    return true;
  });

  useComposerShortcut(keys.now, () => {
    if (nowKind === null) {
      return false;
    }

    if (!vacant) {
      submit({ intent: "steer" });
    } else if (next) {
      now(next);
    }

    return true;
  });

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
            detail={detail?.(item.message)}
            queue={queue}
            actions={actions}
            nowLabel={nowKind === "steer" ? text.steer : text.sendNow}
            nowShortcut={vacant && item === next ? mainChord(keys.now) : null}
            labels={text}
          />
        ))}
      </ItemGroup>
    </section>
  );
};

export { ComposerQueue };

export type { ComposerQueueProps, ComposerQueueShortcuts };
