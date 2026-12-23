import { useComposerQueueActions } from "@erbium-ui/react/composer";
import type {
  ComposerMessage,
  ComposerQueueItem,
  ComposerQueueActionOptions,
} from "@erbium-ui/react/composer";
import type { ComponentProps, ReactNode } from "react";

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
  steer: "Steer",
  steering: "Steering",
  sendNow: "Send now",
  moveUp: "Move up",
  edit: "Edit",
  remove: "Remove",
};

type ComposerQueueLabels = typeof queueLabels;

type ComposerQueueProps<Data, Result> = Omit<
  ComponentProps<typeof ItemGroup>,
  "children"
> &
  ComposerQueueActionOptions<Data, Result> & {
    detail?: (message: ComposerMessage<Data, Result>) => ReactNode;
    labels?: Partial<ComposerQueueLabels>;
  };

type QueueActions<Data, Result> = ReturnType<
  typeof useComposerQueueActions<Data, Result>
>;

const QueuedPrompt = <Data, Result>({
  item,
  first,
  detail,
  actions,
  nowLabel,
  labels,
}: {
  item: ComposerQueueItem<ComposerMessage<Data, Result>>;
  first: boolean;
  detail: ReactNode;
  actions: QueueActions<Data, Result>;
  nowLabel: string;
  labels: ComposerQueueLabels;
}) => {
  const { id, message, status, reason } = item;

  if (actions.isLocked(item)) {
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

  return (
    <Item
      size="xs"
      onKeyDown={(event) => {
        actions.onItemKeyDown(id, event);
      }}
    >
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
              actions.retry(id);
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
            actions.remove(id);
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
  const actions = useComposerQueueActions({
    queue: given,
    onEdit,
    readUploads,
    stash,
    shortcuts,
  });

  const { items, paused, nowKind } = actions;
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
                  actions.resume();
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
            actions={actions}
            nowLabel={nowKind === "steer" ? text.steer : text.sendNow}
            labels={text}
          />
        ))}
      </ItemGroup>
    </section>
  );
};

export { ComposerQueue };

export type { ComposerQueueProps };

export type { ComposerQueueShortcuts } from "@erbium-ui/react/composer";
