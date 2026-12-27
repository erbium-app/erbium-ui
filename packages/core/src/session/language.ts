/* oxlint-disable sonarjs/max-union-size -- Generated unions preserve every language variant. */

// Generated from session language v1.

type SessionJson =
  | null
  | boolean
  | number
  | string
  | readonly SessionJson[]
  | { readonly [key: string]: SessionJson };

type Unrecognized = string & { readonly futureTag: true };

// oxlint-disable-next-line typescript/no-unnecessary-template-expression -- Keep the discriminant disjoint from literal tags.
export type FutureTag = `${Unrecognized}`;

export type LanguageVersion = 1;

export interface Protocol {
  readonly version: number;
  readonly features: readonly string[];
}

export interface FileRef {
  readonly fileId: string;
  readonly bytes: number;
  readonly mediaType: string;
}

export interface Prompt {
  readonly text: string;
  readonly files?: readonly FileRef[];
  readonly images?: readonly FileRef[];
}

export interface Limits {
  readonly depth: number;
  readonly children: number;
  readonly durationMs: number;
  readonly costMicros: number;
  readonly hops: number;
  readonly turns?: number;
  readonly tokens?: number;
}

export interface Target {
  readonly agentId: string;
  readonly revision: number;
  readonly hostId: string;
  readonly accountId?: string;
  readonly model?: string;
  readonly effort?: string;
}

export interface Boundary {
  readonly sessionId: string;
  readonly turnId: string;
}

export type Method = "native" | "rebuild" | "written";

export interface Capabilities {
  readonly resume: boolean;
  readonly nativeFork: boolean;
  readonly steer: boolean;
  readonly interrupt: boolean;
  readonly questions: boolean;
  readonly approvals: boolean;
  readonly images: boolean;
  readonly streaming: boolean;
  readonly tools: boolean;
  readonly localTools?: boolean;
  readonly history: readonly ("rebuild" | "written")[];
  readonly models: readonly {
    readonly id: string;
    readonly efforts: readonly string[];
  }[];
}

export type State =
  | "working"
  | "waitingForPerson"
  | "waitingForChildren"
  | "finished"
  | "failed"
  | "stopped";

export interface Session {
  readonly version: 1;
  readonly id: string;
  readonly workspaceId: string;
  readonly ownerId: string;
  readonly parent?: {
    readonly sessionId: string;
    readonly turnId: string;
    readonly delegationId: string;
    readonly rootId: string;
    readonly depth: number;
  };
  readonly fork?: { readonly sessionId: string; readonly turnId: string };
  readonly target: Target;
  readonly state: State;
  readonly seq: number;
}

export interface Turn {
  readonly sessionId: string;
  readonly id: string;
  readonly attemptId: string;
  readonly commandId: string;
  readonly routeReason?: string;
  readonly target: Target;
}

export type Item =
  | {
      readonly _tag: "Text";
      readonly id: string;
      readonly text: string;
      readonly file?: {
        readonly fileId: string;
        readonly bytes: number;
        readonly mediaType: string;
      };
    }
  | {
      readonly _tag: "ReasoningSummary";
      readonly id: string;
      readonly text: string;
      readonly file?: {
        readonly fileId: string;
        readonly bytes: number;
        readonly mediaType: string;
      };
    }
  | {
      readonly _tag: "Tool";
      readonly id: string;
      readonly name: string;
      readonly status: "completed" | "failed" | "stopped";
      readonly text: string;
      readonly file?: {
        readonly fileId: string;
        readonly bytes: number;
        readonly mediaType: string;
      };
    }
  | { readonly _tag: "Artifact"; readonly id: string; readonly file: FileRef }
  | {
      readonly _tag: "Opaque";
      readonly id: string;
      readonly file?: {
        readonly fileId: string;
        readonly bytes: number;
        readonly mediaType: string;
      };
    }
  | {
      readonly _tag: FutureTag;
      readonly id: string;
      readonly [key: string]: SessionJson;
    };

export type Question =
  | {
      readonly _tag: "Input";
      readonly id: string;
      readonly prompt: string;
      readonly choices: readonly string[];
      readonly audience: "person" | "parent";
    }
  | {
      readonly _tag: "Approval";
      readonly id: string;
      readonly prompt: string;
      readonly tool: string;
    }
  | {
      readonly _tag: FutureTag;
      readonly id: string;
      readonly [key: string]: SessionJson;
    };

export type Control =
  | { readonly _tag: "Steer"; readonly prompt: Prompt }
  | { readonly _tag: "Interrupt" }
  | {
      readonly _tag: "Reply";
      readonly questionId: string;
      readonly text: string;
    }
  | {
      readonly _tag: "Decision";
      readonly questionId: string;
      readonly approved: boolean;
    };

export type Wait =
  | { readonly _tag: "One"; readonly delegationId: string }
  | { readonly _tag: "Any"; readonly delegationIds: readonly string[] }
  | { readonly _tag: "All"; readonly delegationIds: readonly string[] };

export interface ChildResult {
  readonly _tag: "ChildResult";
  readonly childId: string;
  readonly delegationId: string;
  readonly turnId: string;
  readonly outcome: "finished" | "failed" | "stopped";
  readonly summary: string;
}

export interface Command {
  readonly version: 1;
  readonly id: string;
  readonly sessionId: string;
  readonly action:
    | {
        readonly _tag: "Start";
        readonly target: Target;
        readonly prompt: Prompt;
        readonly limits?: {
          readonly depth: number;
          readonly children: number;
          readonly durationMs: number;
          readonly costMicros: number;
          readonly hops: number;
          readonly turns?: number;
          readonly tokens?: number;
        };
      }
    | { readonly _tag: "Message"; readonly prompt: Prompt }
    | {
        readonly _tag: "Control";
        readonly turnId: string;
        readonly control: Control;
      }
    | {
        readonly _tag: "Delegate";
        readonly target: Target;
        readonly prompt: Prompt;
        readonly childId?: string;
        readonly limits?: {
          readonly depth: number;
          readonly children: number;
          readonly durationMs: number;
          readonly costMicros: number;
          readonly hops: number;
          readonly turns?: number;
          readonly tokens?: number;
        };
        readonly context?: string;
        readonly expected?: string;
      }
    | {
        readonly _tag: "Wait";
        readonly wait: Wait;
        readonly wakeOnQuestion: boolean;
      }
    | { readonly _tag: "Stop" }
    | {
        readonly _tag: "Fork";
        readonly turnId: string;
        readonly target: Target;
      }
    | {
        readonly _tag: "Switch";
        readonly turnId: string;
        readonly target: Target;
      };
}

export type Observation =
  | {
      readonly _tag: "ItemStarted";
      readonly itemId: string;
      readonly kind: string;
    }
  | { readonly _tag: "ItemSettled"; readonly item: Item }
  | { readonly _tag: "Asked"; readonly question: Question }
  | {
      readonly _tag: "Applied";
      readonly commandId: string;
      readonly control: Control;
    }
  | {
      readonly _tag: "Usage";
      readonly inputTokens: number;
      readonly outputTokens: number;
      readonly costMicros?: number;
    }
  | {
      readonly _tag: "NativeChild";
      readonly id: string;
      readonly state: string;
      readonly summary: string;
    }
  | {
      readonly _tag: "Handoff";
      readonly source: Boundary;
      readonly method: string;
      readonly omissions: readonly string[];
    }
  | {
      readonly _tag: "Ended";
      readonly outcome: "finished" | "failed" | "stopped";
      readonly uncertain?: boolean;
      readonly summary: string;
    }
  | { readonly _tag: FutureTag; readonly [key: string]: SessionJson };

export interface Preview {
  readonly _tag: "Preview";
  readonly itemId: string;
  readonly revision: number;
  readonly text: string;
}

export interface Emission {
  readonly _tag: "Emission";
  readonly id: string;
  readonly observation: Observation;
}

export interface Waiting {
  readonly _tag: "Waiting";
  readonly waitId: string;
  readonly wait: Wait;
  readonly wakeOnQuestion: boolean;
}

export interface ChildQuestion {
  readonly _tag: "ChildQuestion";
  readonly childId: string;
  readonly delegationId: string;
  readonly question: Question;
  readonly turnId: string;
}

export interface Event {
  readonly version: 1;
  readonly sessionId: string;
  readonly seq: number;
  readonly fact:
    | {
        readonly _tag: "Accepted";
        readonly command: Command;
        readonly actor:
          | { readonly _tag: "Person"; readonly userId: string }
          | {
              readonly _tag: "Agent";
              readonly userId: string;
              readonly sessionId: string;
              readonly turnId: string;
              readonly chain: readonly string[];
            };
      }
    | { readonly _tag: "Started"; readonly turn: Turn }
    | {
        readonly _tag: "Recorded";
        readonly attemptId: string;
        readonly counter: number;
        readonly emission: Emission;
      }
    | { readonly _tag: "StateChanged"; readonly state: State }
    | {
        readonly _tag: "Delegated";
        readonly childId: string;
        readonly delegationId: string;
        readonly parentTurnId: string;
        readonly target: Target;
      }
    | {
        readonly _tag: "Waiting";
        readonly waitId: string;
        readonly wait: Wait;
        readonly wakeOnQuestion: boolean;
      }
    | {
        readonly _tag: "ChildQuestion";
        readonly childId: string;
        readonly delegationId: string;
        readonly question: Question;
        readonly turnId: string;
      }
    | {
        readonly _tag: "ChildResult";
        readonly childId: string;
        readonly delegationId: string;
        readonly turnId: string;
        readonly outcome: "finished" | "failed" | "stopped";
        readonly summary: string;
      }
    | {
        readonly _tag: "Woken";
        readonly waitId: string;
        readonly triggerSeq: number;
      }
    | { readonly _tag: FutureTag; readonly [key: string]: SessionJson };
}

export type Fact = Event["fact"];

export type Accepted = Extract<Fact, { _tag: "Accepted" }>;

export interface LivePreview {
  readonly sessionId: string;
  readonly attemptId: string;
  readonly preview: Preview;
}

export interface SessionItem {
  readonly attemptId: string;
  readonly itemId: string;
  readonly kind: string;
  readonly status:
    | "running"
    | "streaming"
    | "incomplete"
    | "unknown"
    | Extract<Item, { _tag: "Tool" }>["status"];
  readonly preview?: Preview;
  readonly item?: Item;
}

export interface SessionView {
  readonly sessionId: string;
  readonly seq: number;
  readonly state: State;
  readonly turn?: Turn;
  readonly turns: readonly Turn[];
  readonly items: readonly SessionItem[];
  readonly questions: readonly Question[];
  readonly messages: readonly (Accepted & {
    readonly delivery:
      | "queued"
      | "steering"
      | "started"
      | "applied"
      | "unconfirmed";
  })[];
  readonly usage: readonly {
    readonly attemptId: string;
    readonly value: Extract<Observation, { _tag: "Usage" }>;
  }[];
  readonly children: readonly (Extract<Fact, { _tag: "Delegated" }> & {
    readonly notice?: Extract<Fact, { _tag: "ChildQuestion" | "ChildResult" }>;
  })[];
  readonly nativeChildren: readonly (Extract<
    Observation,
    { _tag: "NativeChild" }
  > & { readonly attemptId: string })[];
  readonly waiting?: Extract<Fact, { _tag: "Waiting" }> | undefined;
  readonly handoffs: readonly Extract<Observation, { _tag: "Handoff" }>[];
  readonly end?: Extract<Observation, { _tag: "Ended" }> | undefined;
}

export type ComposerAction = Extract<
  Command["action"],
  { _tag: "Message" | "Control" }
>;
