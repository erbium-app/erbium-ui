import { useSyncExternalStore } from "react";
import type { KeyboardEvent } from "react";
import { flushSync } from "react-dom";

import { noop } from "./attachments";
import {
  useComposerActions,
  useComposerAvailability,
  useComposerRootSession,
} from "./controls";
import { createComposerDraft } from "./core";
import type { ComposerMessage } from "./core";
import { isLocked } from "./queue";
import type { ComposerQueueItem, ComposerQueueView } from "./queue";
import { useComposerShortcut } from "./shortcut";
import type { ComposerShortcut } from "./shortcut";
import type { ComposerStash, ComposerUpload } from "./stash";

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

interface ComposerQueueActionOptions<Data, Result> {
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
  /**
   * Where unsent text goes while a prompt is edited. Without it, or with a draft set aside
   * already, editing needs an empty draft.
   */
  stash?: ComposerStash;
  /** Changes a shortcut, or turns it off with `null`. */
  shortcuts?: Partial<ComposerQueueShortcuts>;
}

const noDraft = () => null;

const hasUploads = (message: ComposerMessage<unknown>) =>
  message.attachments.some(({ result }) => result !== null);

type Listed<Data, Result> = ComposerQueueView<ComposerMessage<Data, Result>>;

/** Queue controls and draft shortcuts for the surrounding composer. */
const useComposerQueueActions = <Data = unknown, Result = unknown>({
  queue: given,
  onEdit,
  readUploads,
  stash,
  shortcuts,
}: ComposerQueueActionOptions<Data, Result> = {}) => {
  const session = useComposerRootSession();
  const own = session?.queue;
  // SAFETY: the root's messages. Without `queue`, `detail` and `onEdit` get `unknown` data.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above.
  const queue = given ?? (own as Listed<Data, Result> | null | undefined);

  if (!queue) {
    throw new Error(
      "useComposerQueueActions needs a `queue`, or a session with one on Composer.Root."
    );
  }

  const { items, paused } = useSyncExternalStore(
    queue.subscribe,
    queue.getSnapshot,
    queue.getSnapshot
  );

  type Prompt = ComposerQueueItem<ComposerMessage<Data, Result>>;

  const { submit, exchange, focus } = useComposerActions();
  const vacant = useComposerAvailability() === "empty";
  const nowKind = session?.now ?? null;
  const keys = { ...queueShortcuts, ...shortcuts };

  const stashed = useSyncExternalStore(
    stash?.subscribe ?? noop,
    stash?.getSnapshot ?? noDraft,
    noDraft
  );

  // The stash holds one draft, which another never pushes out.
  const canHold = stash !== undefined && stashed === null;

  const editable = vacant || canHold;

  const canEdit = (item: Prompt) =>
    !isLocked(item) && (readUploads !== undefined || !hasUploads(item.message));

  const edit = (item: Prompt) => {
    if (
      !editable ||
      !canEdit(item) ||
      !queue.getSnapshot().items.includes(item)
    ) {
      return;
    }

    const { id, message } = item;
    const uploads = readUploads?.(message) ?? [];
    const draft = createComposerDraft(message.document);
    const exchanged = exchange({ draft, uploads });

    if (exchanged) {
      queue.take(id);

      if (exchanged.held) {
        stash?.set(exchanged.held);
      }

      onEdit?.(message);
    }
  };

  const move = (id: string, by: number) => {
    const current = queue.getSnapshot().items;
    queue.move(id, current.findIndex((item) => item.id === id) + by);
  };

  const onItemKeyDown = (id: string, event: KeyboardEvent<HTMLElement>) => {
    const { key, altKey, target } = event;

    if (altKey && (key === "ArrowUp" || key === "ArrowDown")) {
      event.preventDefault();
      // In one step, so the row keeps the focus it would lose by moving.
      flushSync(() => {
        move(id, key === "ArrowUp" ? -1 : 1);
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

  const now = ({ id }: Prompt) => {
    session?.sendNow(id);
  };

  const next = items.find((item) => item.status === "waiting");

  useComposerShortcut(keys.edit, () => {
    const last = items.findLast((item) => !isLocked(item));

    // One that cannot be edited is recalled as text, never passed over for an older one.
    if (!vacant || !last || !canEdit(last)) {
      return false;
    }

    edit(last);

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

  return {
    items,
    paused,
    isLocked,
    editable,
    canEdit,
    edit,
    move,
    now,
    nowKind,
    onItemKeyDown,
    remove: queue.take,
    resume: queue.resume,
    retry: (id: string) => {
      queue.retry(id);
      queue.resume();
    },
  };
};

export { useComposerQueueActions };

export type { ComposerQueueActionOptions, ComposerQueueShortcuts };
