/*
 * OpenCode v2 contracts for Erbium's chat components: the types its clients return, the status
 * checks a view renders with, and one pure reducer that folds ordered OpenCode events into a
 * session view. Live readers and replayed logs run the same reducer, so the same events in the
 * same order always give the same view. Nothing here imports React or a runtime OpenCode package;
 * the types come from `@opencode/client`'s generated wire shapes and are erased at build time.
 */
/* oxlint-disable complexity, sonarjs/cognitive-complexity, sonarjs/max-switch-cases, anti-slop/require-readable-spacing, sonarjs/no-undefined-assignment, typescript/switch-exhaustiveness-check -- The reducer mirrors every OpenCode event in one switch; OpenCode's optional fields are cleared with undefined in its wire views. */
import type {
  AgentID,
  FormInfo,
  ModelRef,
  MoneyUSD,
  OpenCodeEvent,
  PermissionRequest,
  SessionContextUsageInfo,
  SessionInboxInfo,
  SessionMessageAssistant,
  SessionMessageAssistantReasoning,
  SessionMessageAssistantText,
  SessionMessageAssistantTool,
  SessionMessageCompaction,
  SessionMessageIdle,
  SessionMessageInfo,
  SessionMessageShell,
  SessionMessageToolStateCompleted,
  SessionMessageToolStateError,
  SessionMessageToolStateRunning,
  SessionMessageToolStateStreaming,
  SessionRevert,
  SessionStatus,
  SessionStructuredError,
  TokenUsageInfo,
  ToolContent,
} from "@opencode/client";

export type {
  FileDiffInfo,
  FormAnswer,
  FormField,
  FormID,
  FormInfo,
  FormOption,
  FormValue,
  ModelRef,
  MoneyUSD,
  OpenCodeEvent,
  PermissionID,
  PermissionReply,
  PermissionRequest,
  PromptFileAttachment,
  SessionContextUsageInfo,
  SessionContextUsageWindow,
  SessionInboxDelivery,
  SessionInboxInfo,
  SessionMessageAssistant,
  SessionMessageAssistantReasoning,
  SessionMessageAssistantText,
  SessionMessageAssistantTool,
  SessionMessageCompaction,
  SessionMessageIdle,
  SessionMessageInfo,
  SessionMessageShell,
  SessionMessageToolStateCompleted,
  SessionMessageToolStateError,
  SessionMessageToolStateRunning,
  SessionMessageToolStateStreaming,
  SessionPromptInput,
  SessionRevert,
  SessionStatus,
  SessionStructuredError,
  TokenUsageInfo,
  ToolContent,
} from "@opencode/client";

/** The status of one OpenCode tool entry: partial input, running, completed or failed. */
type SessionMessageToolStateStatus =
  SessionMessageAssistantTool["state"]["status"];

/** Connection status, as OpenCode's client connection reports it. */
type ConnectionStatus = "connected" | "connecting" | "reconnecting";

/** An OpenCode client connection event, which rides beside its session event stream. */
interface OpenCodeConnectionEvent {
  readonly type: "client.connection";
  readonly data: {
    readonly status: ConnectionStatus | "disconnected";
    readonly attempt?: number;
    readonly error?: string;
  };
}

interface OpenCodeReplayEvent {
  readonly type: "session.message.content.updated";
  readonly id: string;
  readonly created: number;
  readonly data: {
    readonly messageID: string;
    readonly content: SessionMessageAssistant["content"];
  };
}

interface OpenCodeUsageEvent {
  readonly type: "session.usage.recorded";
  readonly id: string;
  readonly created: number;
  readonly data: {
    readonly cost: MoneyUSD;
    readonly tokens: TokenUsageInfo;
  };
}

type OpenCodeSessionEvent =
  | OpenCodeEvent
  | OpenCodeConnectionEvent
  | OpenCodeReplayEvent
  | OpenCodeUsageEvent;

/** Usage the session has recorded so far. */
interface OpenCodeUsage {
  readonly cost: MoneyUSD;
  readonly tokens: TokenUsageInfo;
}

/** The view one session's events reduce to. */
interface OpenCodeSessionState {
  readonly messages: readonly SessionMessageInfo[];
  readonly permissions: readonly PermissionRequest[];
  readonly forms: readonly FormInfo[];
  readonly inbox: readonly SessionInboxInfo[];
  readonly status: SessionStatus;
  readonly connection: ConnectionStatus;
  readonly usage?: OpenCodeUsage;
  readonly context?: SessionContextUsageInfo;
  readonly revert?: SessionRevert;
  readonly agent?: AgentID;
  readonly model?: ModelRef;
}

const idleStatus: SessionStatus = { type: "idle" };

const initialSessionState: OpenCodeSessionState = {
  connection: "connected",
  forms: [],
  inbox: [],
  messages: [],
  permissions: [],
  status: idleStatus,
};

/** Whether a session is working, including while it waits to try a failed step again. */
const isResponseBusy = (status: SessionStatus) =>
  status.type === "busy" || status.type === "retry";

/** Whether the session has stopped. */
const isResponseSettled = (status: SessionStatus) => !isResponseBusy(status);

/** Whether to show a waiting state: work is under way and there is nothing to read yet. */
const isResponsePending = (status: SessionStatus, text: string) =>
  isResponseBusy(status) && text.trim() === "";

/** Whether the client lost its event stream and is reconnecting. */
const isResponseReconnecting = (connection: ConnectionStatus) =>
  connection === "reconnecting";

/** Whether the status is a scheduled retry after a failed step. */
const isRetryStatus = (
  status: SessionStatus
): status is Extract<SessionStatus, { type: "retry" }> =>
  status.type === "retry";

/** A structured session error as one readable sentence. */
const sessionErrorText = (error: SessionStructuredError) =>
  error.message.trim() === "" ? error.type : error.message;

/** Whether a value is an OpenCode structured error rather than a React node. */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- a React node can be any value; this checks for the error shape at the boundary.
const isSessionError = (value: unknown): value is SessionStructuredError => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (!("type" in value) || !("message" in value)) {
    return false;
  }

  return typeof value.type === "string" && typeof value.message === "string";
};

/** The text parts of an assistant message, in order. */
const assistantText = (message: SessionMessageAssistant) =>
  message.content
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join("");

/** The text of any message, for a title, a copy action or a prompt outline. */
const sessionMessageText = (message: SessionMessageInfo) => {
  switch (message.type) {
    case "assistant": {
      return assistantText(message);
    }
    case "user":
    case "synthetic":
    case "system":
    case "skill": {
      return message.text;
    }
    case "compaction": {
      return message.status === "failed" ? "" : message.summary;
    }
    case "shell": {
      return message.command;
    }
    case "agent-switched": {
      return `Switched to agent ${message.agent}`;
    }
    case "model-switched": {
      return `Switched to model ${message.model.id}`;
    }
    case "location-switched": {
      return message.location.directory;
    }
    case "idle": {
      return "";
    }
    default: {
      return "";
    }
  }
};

/** The plain text of tool output content, lines joined. */
const toolContentText = (content: readonly ToolContent[]) =>
  content
    .flatMap((item) =>
      item.type === "text" ? [item.text] : [item.name ?? item.uri]
    )
    .join("\n");

/* Replaces one message by id, keeping the list the same length. */
const replaceAt = <Item>(
  list: readonly Item[],
  index: number,
  item: Item
): readonly Item[] => [...list.slice(0, index), item, ...list.slice(index + 1)];

const updateMessage = (
  state: OpenCodeSessionState,
  id: string,
  update: (message: SessionMessageInfo) => SessionMessageInfo
): OpenCodeSessionState => ({
  ...state,
  messages: state.messages.map((message) =>
    message.id === id ? update(message) : message
  ),
});

const updateAssistant = (
  state: OpenCodeSessionState,
  id: string,
  update: (message: SessionMessageAssistant) => SessionMessageAssistant
): OpenCodeSessionState =>
  updateMessage(state, id, (message) =>
    message.type === "assistant" ? update(message) : message
  );

const updateTool = (
  state: OpenCodeSessionState,
  assistantMessageID: string,
  toolID: string,
  update: (tool: SessionMessageAssistantTool) => SessionMessageAssistantTool
): OpenCodeSessionState =>
  updateAssistant(state, assistantMessageID, (assistant) => ({
    ...assistant,
    content: assistant.content.map((part) =>
      part.type === "tool" && part.id === toolID ? update(part) : part
    ),
  }));

const appendMessage = (
  state: OpenCodeSessionState,
  message: SessionMessageInfo
): OpenCodeSessionState =>
  state.messages.some((existing) => existing.id === message.id)
    ? state
    : { ...state, messages: [...state.messages, message] };

const updateTextPart = (
  assistant: SessionMessageAssistant,
  ordinal: number,
  update: (part: SessionMessageAssistantText) => SessionMessageAssistantText
): SessionMessageAssistant => {
  const part = assistant.content.filter(
    (item): item is SessionMessageAssistantText => item.type === "text"
  )[ordinal];

  if (!part) {
    return assistant;
  }

  let seen = -1;

  return {
    ...assistant,
    content: assistant.content.map((item) => {
      if (item.type !== "text") {
        return item;
      }

      seen += 1;

      return seen === ordinal ? update(item) : item;
    }),
  };
};

const updateReasoningPart = (
  assistant: SessionMessageAssistant,
  ordinal: number,
  update: (
    part: SessionMessageAssistantReasoning
  ) => SessionMessageAssistantReasoning
): SessionMessageAssistant => {
  const part = assistant.content.filter(
    (item): item is SessionMessageAssistantReasoning =>
      item.type === "reasoning"
  )[ordinal];

  if (!part) {
    return assistant;
  }

  let seen = -1;

  return {
    ...assistant,
    content: assistant.content.map((item) => {
      if (item.type !== "reasoning") {
        return item;
      }

      seen += 1;

      return seen === ordinal ? update(item) : item;
    }),
  };
};

const appendPart = (
  assistant: SessionMessageAssistant,
  part: SessionMessageAssistant["content"][number]
): SessionMessageAssistant => ({
  ...assistant,
  content: [...assistant.content, part],
});

/* Number of text or reasoning parts before appending at an ordinal. */
const countParts = (
  assistant: SessionMessageAssistant,
  kind: "text" | "reasoning"
) => assistant.content.filter((part) => part.type === kind).length;

const settleAssistant = (
  assistant: SessionMessageAssistant,
  created: number,
  error?: SessionStructuredError
): SessionMessageAssistant => {
  if (assistant.time.completed !== undefined) {
    return { ...assistant, retry: undefined };
  }

  return {
    ...assistant,
    error: assistant.error ??
      error ?? {
        message: "Step interrupted",
        type: "aborted",
      },
    finish: assistant.finish ?? "error",
    retry: undefined,
    time: { ...assistant.time, completed: created },
  };
};

const latestAssistant = (messages: readonly SessionMessageInfo[]) =>
  messages.findLast(
    (message): message is SessionMessageAssistant =>
      message.type === "assistant"
  );

const settleIdle = (
  state: OpenCodeSessionState,
  outcome: SessionMessageIdle["outcome"],
  id: string,
  created: number,
  error?: SessionStructuredError
): OpenCodeSessionState => {
  let next = state;
  const current = latestAssistant(next.messages);

  if (current) {
    next = updateAssistant(next, current.id, (assistant) =>
      settleAssistant(assistant, created, error)
    );
  }

  // A failed stream can leave retry state on an assistant that already completed.
  const latest = latestAssistant(next.messages);

  if (latest?.retry) {
    next = updateAssistant(next, latest.id, (assistant) => ({
      ...assistant,
      retry: undefined,
    }));
  }

  return appendMessage(next, {
    error,
    id,
    outcome,
    time: { created },
    type: "idle",
  });
};

const updateInbox = (
  state: OpenCodeSessionState,
  id: string,
  update: (item: SessionInboxInfo) => SessionInboxInfo | null
): OpenCodeSessionState => {
  const found = state.inbox.find((item) => item.id === id);

  if (!found) {
    return state;
  }

  const next = update(found);

  return {
    ...state,
    inbox: next
      ? state.inbox.map((item) => (item.id === id ? next : item))
      : state.inbox.filter((item) => item.id !== id),
  };
};

/** Removes one inbox item from the pending list and from the transcript. */
const retractInbox = (state: OpenCodeSessionState, id: string) => ({
  ...state,
  inbox: state.inbox.filter((item) => item.id !== id),
  messages: state.messages.filter((message) => message.id !== id),
});

const materializeInbox = (
  state: OpenCodeSessionState,
  item: SessionInboxInfo
): OpenCodeSessionState => {
  if (state.messages.some((message) => message.id === item.id)) {
    return state;
  }

  if (item.type === "user") {
    return appendMessage(state, {
      agents: item.payload.agents,
      files: item.payload.files,
      id: item.id,
      metadata: item.payload.metadata,
      skills: item.payload.skills,
      text: item.payload.text,
      time: { created: item.time.created },
      type: "user",
    });
  }

  if (item.type === "synthetic") {
    return appendMessage(state, {
      description: item.payload.description,
      id: item.id,
      metadata: item.payload.metadata,
      text: item.payload.text,
      time: { created: item.time.created },
      type: "synthetic",
    });
  }

  return state;
};

const toInboxItem = (
  event: Extract<OpenCodeEvent, { type: "session.inbox.enqueued" }>,
  item: Extract<
    OpenCodeEvent,
    { type: "session.inbox.enqueued" }
  >["data"]["item"]
): SessionInboxInfo => {
  const common = {
    delivery: item.delivery,
    id: event.data.inboxID,
    sessionID: event.data.sessionID,
    time: { created: event.created },
  };

  if (item.type === "user") {
    return { ...common, payload: item.payload, type: "user" };
  }

  if (item.type === "synthetic") {
    return { ...common, payload: item.payload, type: "synthetic" };
  }

  if (item.type === "compaction") {
    return { ...common, payload: item.payload, type: "compaction" };
  }

  return { ...common, payload: item.payload, type: "move" };
};

const applyInboxEnqueued = (
  state: OpenCodeSessionState,
  event: Extract<OpenCodeEvent, { type: "session.inbox.enqueued" }>
): OpenCodeSessionState => {
  const { item } = event.data;

  // The generated event carries the item's payload and delivery; the inbox entry adds its
  // id, session and creation time.
  const inboxItem = toInboxItem(event, item);

  return materializeInbox(
    { ...state, inbox: [...state.inbox, inboxItem] },
    inboxItem
  );
};

const applyCompactionEnded = (
  state: OpenCodeSessionState,
  event: Extract<OpenCodeEvent, { type: "session.compaction.ended" }>
): OpenCodeSessionState => {
  const index = state.messages.findLastIndex(
    (message) => message.type === "compaction" && message.status === "running"
  );

  const running = index === -1 ? undefined : state.messages[index];

  const completed: SessionMessageCompaction = {
    cost: event.data.cost,
    credentialID: event.data.credentialID,
    id: running?.id ?? event.id,
    metadata: running?.metadata ?? event.metadata,
    model: event.data.model,
    native: event.data.native,
    reason: event.data.reason,
    status: "completed",
    summary: event.data.text,
    time: running?.time ?? { created: event.created },
    tokens: event.data.tokens,
    type: "compaction",
  };

  if (running) {
    return {
      ...state,
      messages: replaceAt(state.messages, index, completed),
    };
  }

  return appendMessage(state, completed);
};

const applyCompactionFailed = (
  state: OpenCodeSessionState,
  event: Extract<OpenCodeEvent, { type: "session.compaction.failed" }>
): OpenCodeSessionState => {
  const index = state.messages.findLastIndex(
    (message) => message.type === "compaction" && message.status === "running"
  );

  const running = index === -1 ? undefined : state.messages[index];

  const failed: SessionMessageCompaction = {
    cost: event.data.cost,
    error: event.data.error,
    id: running?.id ?? event.data.inputID ?? event.id,
    metadata: running?.metadata ?? event.metadata,
    reason: event.data.reason,
    status: "failed",
    time: running?.time ?? { created: event.created },
    tokens: event.data.tokens,
    type: "compaction",
  };

  if (running) {
    return {
      ...state,
      messages: replaceAt(state.messages, index, failed),
    };
  }

  return appendMessage(state, failed);
};

/**
 * Folds one OpenCode event into the session view. Pure: the same events in the same order give
 * the same view whether they arrived live or from a replayed log.
 */
const applySessionEvent = (
  state: OpenCodeSessionState,
  event: OpenCodeSessionEvent
): OpenCodeSessionState => {
  switch (event.type) {
    case "client.connection": {
      const status =
        event.data.status === "disconnected"
          ? "reconnecting"
          : event.data.status;

      return { ...state, connection: status };
    }

    case "session.status": {
      return { ...state, status: event.data.status };
    }
    case "session.execution.started": {
      return { ...state, status: { type: "busy" } };
    }
    case "session.execution.succeeded": {
      return {
        ...settleIdle(state, "succeeded", event.id, event.created),
        status: idleStatus,
      };
    }
    case "session.execution.failed": {
      return {
        ...settleIdle(
          state,
          "failed",
          event.id,
          event.created,
          event.data.error
        ),
        status: idleStatus,
      };
    }
    case "session.execution.interrupted": {
      return event.data.reason === "shutdown"
        ? state
        : {
            ...settleIdle(state, "interrupted", event.id, event.created),
            status: idleStatus,
          };
    }
    case "session.step.started": {
      const existing = state.messages.find(
        (message) => message.id === event.data.assistantMessageID
      );

      if (existing?.type === "assistant") {
        return updateAssistant(state, existing.id, (assistant) => ({
          ...assistant,
          agent: event.data.agent,
          credentialID: event.data.credentialID,
          error: undefined,
          finish: undefined,
          model: event.data.model,
          native: undefined,
          rawFinish: undefined,
          retry: undefined,
          snapshot:
            event.data.snapshot === undefined
              ? assistant.snapshot
              : { ...assistant.snapshot, start: event.data.snapshot },
          time: {
            created: event.data.started,
          },
        }));
      }

      let next = state;

      for (const message of state.messages) {
        if (
          message.type === "assistant" &&
          message.time.completed === undefined
        ) {
          next = updateAssistant(next, message.id, (assistant) => ({
            ...assistant,
            retry: undefined,
            time: { ...assistant.time, completed: event.created },
          }));
        }
      }

      const latest = latestAssistant(next.messages);

      if (latest?.retry) {
        next = updateAssistant(next, latest.id, (assistant) => ({
          ...assistant,
          retry: undefined,
        }));
      }

      return appendMessage(next, {
        agent: event.data.agent,
        content: [],
        credentialID: event.data.credentialID,
        id: event.data.assistantMessageID,
        metadata: event.metadata,
        model: event.data.model,
        snapshot:
          event.data.snapshot === undefined
            ? undefined
            : { start: event.data.snapshot },
        time: { created: event.data.started },
        type: "assistant",
      });
    }

    case "session.step.first-token": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) => ({
          ...assistant,
          time: { ...assistant.time, firstToken: event.created },
        })
      );
    }
    case "session.step.streamed": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) => ({
          ...assistant,
          time: { ...assistant.time, streamed: event.created },
        })
      );
    }
    case "session.step.ended": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) => ({
          ...assistant,
          cost: event.data.cost,
          finish: event.data.finish,
          native: event.data.native,
          rawFinish: event.data.rawFinish,
          snapshot:
            event.data.snapshot === undefined
              ? assistant.snapshot
              : { ...assistant.snapshot, end: event.data.snapshot },
          time: { ...assistant.time, completed: event.created },
          tokens: event.data.tokens,
        })
      );
    }
    case "session.step.failed": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) =>
          assistant.time.completed === undefined
            ? {
                ...assistant,
                cost: event.data.cost ?? assistant.cost,
                error: event.data.error,
                finish: event.data.finish ?? "error",
                native: event.data.native,
                rawFinish: event.data.rawFinish,
                retry: undefined,
                snapshot:
                  event.data.snapshot === undefined
                    ? assistant.snapshot
                    : { ...assistant.snapshot, end: event.data.snapshot },
                time: { ...assistant.time, completed: event.created },
                tokens: event.data.tokens ?? assistant.tokens,
              }
            : assistant
      );
    }
    case "session.text.started": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) => {
          if (event.data.ordinal < countParts(assistant, "text")) {
            return assistant;
          }

          return appendPart(assistant, { text: "", type: "text" });
        }
      );
    }
    case "session.text.delta": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) =>
          assistant.time.completed === undefined
            ? updateTextPart(assistant, event.data.ordinal, (part) => ({
                ...part,
                text: part.text + event.data.delta,
              }))
            : assistant
      );
    }
    case "session.text.ended": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) => {
          const ended =
            countParts(assistant, "text") <= event.data.ordinal
              ? appendPart(assistant, { text: "", type: "text" })
              : assistant;

          return updateTextPart(ended, event.data.ordinal, (part) => {
            const next = { ...part, text: event.data.text };

            if (event.data.native !== undefined) {
              next.native = event.data.native;
            }

            return next;
          });
        }
      );
    }
    case "session.reasoning.started": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) => {
          if (event.data.ordinal < countParts(assistant, "reasoning")) {
            return assistant;
          }

          const part = {
            text: "",
            time: { created: event.created },
            type: "reasoning" as const,
          };

          return appendPart(
            assistant,
            event.data.native === undefined
              ? part
              : { ...part, native: event.data.native }
          );
        }
      );
    }
    case "session.reasoning.delta": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) =>
          assistant.time.completed === undefined
            ? updateReasoningPart(assistant, event.data.ordinal, (part) =>
                part.time?.completed === undefined
                  ? { ...part, text: part.text + event.data.delta }
                  : part
              )
            : assistant
      );
    }
    case "session.reasoning.ended": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) => {
          const ended =
            countParts(assistant, "reasoning") <= event.data.ordinal
              ? appendPart(assistant, {
                  text: "",
                  time: { created: event.created },
                  type: "reasoning",
                })
              : assistant;

          return updateReasoningPart(ended, event.data.ordinal, (part) => {
            const next = {
              ...part,
              text: event.data.text,
              time: {
                created: part.time?.created ?? event.created,
                completed: event.created,
              },
            };

            if (event.data.native !== undefined) {
              next.native = event.data.native;
            }

            return next;
          });
        }
      );
    }
    case "session.tool.input.started": {
      return updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) =>
          assistant.content.some(
            (part) => part.type === "tool" && part.id === event.data.id
          )
            ? assistant
            : appendPart(assistant, {
                id: event.data.id,
                name: event.data.name,
                state: { input: "", status: "streaming" },
                time: { created: event.created },
                type: "tool",
              })
      );
    }
    case "session.tool.input.delta": {
      return updateTool(
        state,
        event.data.assistantMessageID,
        event.data.id,
        (tool) => {
          if (tool.state.status !== "streaming") {
            return tool;
          }

          return {
            ...tool,
            state: {
              input: tool.state.input + event.data.delta,
              status: "streaming",
            },
          };
        }
      );
    }
    case "session.tool.input.ended": {
      return updateTool(
        state,
        event.data.assistantMessageID,
        event.data.id,
        (tool) =>
          tool.state.status === "streaming"
            ? {
                ...tool,
                state: {
                  input: event.data.text,
                  status: "streaming",
                } satisfies SessionMessageToolStateStreaming,
              }
            : tool
      );
    }
    case "session.tool.called": {
      return updateTool(
        state,
        event.data.assistantMessageID,
        event.data.id,
        (tool) =>
          tool.state.status === "streaming"
            ? {
                ...tool,
                executed: event.data.executed,
                native: event.data.native,
                state: {
                  input: event.data.input,
                  metadata: {},
                  status: "running",
                } satisfies SessionMessageToolStateRunning,
                time: { ...tool.time, ran: event.created },
              }
            : tool
      );
    }
    case "session.tool.durable": {
      return updateTool(
        state,
        event.data.assistantMessageID,
        event.data.id,
        (tool) =>
          tool.state.status === "running"
            ? {
                ...tool,
                state: { ...tool.state, data: event.data.data },
              }
            : tool
      );
    }
    case "session.tool.progress": {
      return updateTool(
        state,
        event.data.assistantMessageID,
        event.data.id,
        (tool) =>
          tool.state.status === "running"
            ? {
                ...tool,
                state: { ...tool.state, metadata: event.data.metadata },
              }
            : tool
      );
    }
    case "session.tool.success": {
      return updateTool(
        state,
        event.data.assistantMessageID,
        event.data.id,
        (tool) =>
          tool.state.status === "running"
            ? {
                ...tool,
                executed: event.data.executed || tool.executed === true,
                native:
                  event.data.native === undefined
                    ? tool.native
                    : { ...tool.native, ...event.data.native },
                state: {
                  content: event.data.content,
                  input: tool.state.input,
                  metadata: event.data.metadata,
                  status: "completed",
                } satisfies SessionMessageToolStateCompleted,
                time: { ...tool.time, completed: event.created },
              }
            : tool
      );
    }
    case "session.tool.failed": {
      return updateTool(
        state,
        event.data.assistantMessageID,
        event.data.id,
        (tool) =>
          tool.state.status === "streaming" || tool.state.status === "running"
            ? {
                ...tool,
                executed: event.data.executed || tool.executed === true,
                native: event.data.native
                  ? { ...tool.native, ...event.data.native }
                  : tool.native,
                state: {
                  content: event.data.content,
                  error: event.data.error,
                  input:
                    tool.state.status === "streaming" ? {} : tool.state.input,
                  metadata: event.data.metadata,
                  status: "error",
                } satisfies SessionMessageToolStateError,
                time: { ...tool.time, completed: event.created },
              }
            : tool
      );
    }
    case "session.retry.scheduled": {
      const next = updateAssistant(
        state,
        event.data.assistantMessageID,
        (assistant) => ({
          ...assistant,
          retry: {
            attempt: event.data.attempt,
            at: event.data.at,
            error: event.data.error,
          },
        })
      );

      return {
        ...next,
        status: {
          attempt: event.data.attempt,
          message: event.data.error.message,
          next: event.data.at,
          type: "retry",
        },
      };
    }

    case "session.compaction.started": {
      const running: SessionMessageCompaction = {
        id: event.data.inputID ?? event.id,
        metadata: event.metadata,
        reason: event.data.reason,
        status: "running",
        summary: "",
        time: { created: event.created },
        type: "compaction",
      };

      return applyCompactionEvent(state, running);
    }

    case "session.compaction.delta": {
      const index = state.messages.findLastIndex(
        (message) =>
          message.type === "compaction" && message.status === "running"
      );

      const running = index === -1 ? undefined : state.messages[index];

      if (running?.type !== "compaction" || running.status !== "running") {
        return state;
      }

      return {
        ...state,
        messages: replaceAt(state.messages, index, {
          ...running,
          summary: running.summary + event.data.text,
        }),
      };
    }

    case "session.compaction.ended": {
      return applyCompactionEnded(state, event);
    }
    case "session.compaction.failed": {
      return applyCompactionFailed(state, event);
    }
    case "session.inbox.enqueued": {
      return applyInboxEnqueued(state, event);
    }
    case "session.inbox.delivered": {
      const { inboxID } = event.data;
      const message = state.messages.find((item) => item.id === inboxID);

      const delivered =
        message === undefined
          ? undefined
          : { ...message, time: { created: event.created } };

      return {
        ...state,
        inbox: state.inbox.filter((item) => item.id !== inboxID),
        messages: delivered
          ? [...state.messages.filter((item) => item.id !== inboxID), delivered]
          : state.messages,
      };
    }

    case "session.inbox.cancelled": {
      return retractInbox(state, event.data.inboxID);
    }
    case "session.inbox.delivery.changed": {
      return updateInbox(state, event.data.inboxID, (item) => ({
        ...item,
        delivery: event.data.delivery,
      }));
    }
    case "session.agent.selected": {
      const next: OpenCodeSessionState = { ...state, agent: event.data.agent };

      return appendMessage(next, {
        agent: event.data.agent,
        id: event.id,
        metadata: event.metadata,
        previous: event.data.previous ?? state.agent,
        time: { created: event.created },
        type: "agent-switched",
      });
    }

    case "session.model.selected": {
      const next: OpenCodeSessionState = { ...state, model: event.data.model };

      return appendMessage(next, {
        id: event.id,
        metadata: event.metadata,
        model: event.data.model,
        previous: event.data.previous ?? state.model,
        time: { created: event.created },
        type: "model-switched",
      });
    }

    case "session.synthetic": {
      return appendMessage(state, {
        description: event.data.description,
        id: event.id,
        metadata: event.data.metadata,
        text: event.data.text,
        time: { created: event.created },
        type: "synthetic",
      });
    }
    case "session.instructions.updated": {
      return event.data.text === undefined
        ? state
        : appendMessage(state, {
            description: `Instructions updated: ${Object.keys(event.data.delta).join(", ")}`,
            id: event.id,
            metadata: event.metadata,
            text: event.data.text,
            time: { created: event.created },
            type: "system",
          });
    }
    case "session.shell.started": {
      return appendMessage(state, {
        command: event.data.shell.command,
        exit: event.data.shell.exit,
        id: event.id,
        metadata: event.metadata,
        shellID: event.data.shell.id,
        status: event.data.shell.status,
        time: { created: event.created },
        type: "shell",
      });
    }
    case "session.shell.ended": {
      return updateMessage(
        state,
        findShellID(state.messages, event.data.shell.id),
        (message) =>
          message.type === "shell"
            ? {
                ...message,
                exit: event.data.shell.exit,
                output: event.data.output,
                status: event.data.shell.status,
                time: { ...message.time, completed: event.created },
              }
            : message
      );
    }
    case "session.usage.updated":
    case "session.usage.recorded": {
      return {
        ...state,
        usage: { cost: event.data.cost, tokens: event.data.tokens },
      };
    }
    case "session.revert.staged": {
      return { ...state, revert: event.data.revert };
    }
    case "session.revert.cleared": {
      return { ...state, revert: undefined };
    }
    case "session.revert.committed": {
      const at = state.messages.findIndex(
        (message) => message.id === event.data.to
      );

      return {
        ...state,
        messages: at === -1 ? state.messages : state.messages.slice(0, at),
        revert: undefined,
      };
    }

    case "permission.asked": {
      return state.permissions.some((request) => request.id === event.data.id)
        ? state
        : { ...state, permissions: [...state.permissions, event.data] };
    }
    case "permission.replied": {
      return {
        ...state,
        permissions: state.permissions.filter(
          (request) => request.id !== event.data.requestID
        ),
      };
    }
    case "form.created": {
      return state.forms.some((form) => form.id === event.data.form.id)
        ? state
        : { ...state, forms: [...state.forms, event.data.form] };
    }
    case "form.replied":
    case "form.cancelled": {
      return {
        ...state,
        forms: state.forms.filter((form) => form.id !== event.data.id),
      };
    }
    case "session.message.content.updated": {
      return updateAssistant(state, event.data.messageID, (assistant) => ({
        ...assistant,
        content: event.data.content,
      }));
    }
    default: {
      return state;
    }
  }
};

const findShellID = (
  messages: readonly SessionMessageInfo[],
  shellID: string
) =>
  messages.find(
    (message): message is SessionMessageShell =>
      message.type === "shell" && message.shellID === shellID
  )?.id ?? "";

/* A compaction that starts replaces a running one with the same id, or appends. */
const applyCompactionEvent = (
  state: OpenCodeSessionState,
  running: SessionMessageCompaction
): OpenCodeSessionState => {
  const index = state.messages.findLastIndex(
    (message) =>
      message.type === "compaction" &&
      message.status === "running" &&
      message.id === running.id
  );

  return index === -1
    ? appendMessage(state, running)
    : { ...state, messages: replaceAt(state.messages, index, running) };
};

/** Folds ordered OpenCode events into a session view. */
const reduceSessionEvents = (
  events: Iterable<OpenCodeSessionEvent>,
  initial: OpenCodeSessionState = initialSessionState
): OpenCodeSessionState => {
  let state = initial;

  for (const event of events) {
    state = applySessionEvent(state, event);
  }

  return state;
};

export {
  applySessionEvent,
  assistantText,
  initialSessionState,
  isResponseBusy,
  isResponsePending,
  isResponseReconnecting,
  isResponseSettled,
  isRetryStatus,
  isSessionError,
  reduceSessionEvents,
  sessionErrorText,
  sessionMessageText,
  toolContentText,
};

export type {
  ConnectionStatus,
  OpenCodeConnectionEvent,
  OpenCodeSessionEvent,
  OpenCodeSessionState,
  OpenCodeUsage,
  SessionMessageToolStateStatus,
};
