import type {
  Capabilities,
  ComposerAction,
  Control,
  Prompt,
  SessionItem,
  SessionView,
} from "./language";

export type * from "./language";

export interface SessionControls {
  view: Pick<SessionView, "state" | "turn" | "questions" | "end">;
  capabilities: Capabilities;
}

export const traceText = ({ item, preview, kind }: SessionItem) => {
  if (
    !["Text", "ReasoningSummary", "Tool", "Artifact"].includes(
      item?._tag ?? kind
    )
  ) {
    return "Unknown item";
  }

  if (item?._tag === "Tool") {
    return item.name;
  }

  if (item?._tag === "Text" || item?._tag === "ReasoningSummary") {
    return item.text;
  }

  return (
    preview?.text ?? (kind === "ReasoningSummary" ? "Reasoning summary" : kind)
  );
};

const allowsImages = (caps: Capabilities, prompt: Prompt) =>
  caps.images || (prompt.images?.length ?? 0) === 0;

export const sessionControl = (
  { view, capabilities }: SessionControls,
  control: Control
): ComposerAction | null => {
  const { turn, state, questions } = view;

  if (
    !turn ||
    view.end?.uncertain === true ||
    !(state === "working" || state === "waitingForPerson")
  ) {
    return null;
  }

  switch (control._tag) {
    case "Interrupt": {
      if (!capabilities.interrupt) {
        return null;
      }

      break;
    }

    case "Steer": {
      if (
        !capabilities.steer ||
        state !== "working" ||
        questions.length > 0 ||
        !allowsImages(capabilities, control.prompt)
      ) {
        return null;
      }

      break;
    }

    case "Reply": {
      if (
        !capabilities.questions ||
        !questions.some(
          (q) =>
            q._tag === "Input" &&
            q.audience === "person" &&
            q.id === control.questionId
        )
      ) {
        return null;
      }

      break;
    }

    case "Decision": {
      if (
        !capabilities.approvals ||
        !questions.some(
          (q) => q._tag === "Approval" && q.id === control.questionId
        )
      ) {
        return null;
      }

      break;
    }

    default: {
      return null;
    }
  }

  return { _tag: "Control", turnId: turn.id, control };
};

export const sessionMessage = (
  { view, capabilities }: SessionControls,
  prompt: Prompt
): ComposerAction | null => {
  if (
    view.state !== "finished" ||
    view.end?.uncertain === true ||
    view.questions.length > 0 ||
    !allowsImages(capabilities, prompt)
  ) {
    return null;
  }

  return { _tag: "Message", prompt };
};
