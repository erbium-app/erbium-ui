import type {
  Command,
  SessionView,
  Turn,
  SessionItem,
} from "@erbium-ui/react/session";
import { replyScript } from "@erbium/showcase/scripted-session";

import { generatedFile } from "./tools";

/** Whether a prompt asks for pictures, which the scripted agent then generates. */
const asksForImages = (prompt: string) =>
  /\b(?:image|images|picture|photo|draw|illustration|poster|generate)\b/iu.test(
    prompt
  );

export const scriptedRun = (
  base: SessionView,
  command: Command,
  answer?: string
) => {
  const { action, sessionId, id } = command;

  if (action._tag !== "Start" && action._tag !== "Message") {
    throw new Error("Expected a prompt");
  }

  const target = action._tag === "Start" ? action.target : base.turn?.target;

  if (!target) {
    throw new Error("No target");
  }

  const turn: Turn = {
    id: `turn-${id}`,
    attemptId: `attempt-${id}`,
    commandId: id,
    sessionId,
    target,
  };

  const prompt = action.prompt.text;
  const draw = asksForImages(prompt);

  const script = replyScript(
    answer ??
      (draw
        ? "Here are two images for your prompt."
        : "The demo workspace contains the chat, store and session modules. This scripted reply shows how a session streams."),
    {
      tools: [
        {
          name: draw ? "Generate images" : "List workspace",
          output: draw
            ? "Two images"
            : "agent.server.ts, store.server.ts, runs.server.ts",
        },
      ],
    }
  );

  return script.map(({ after, view }) => {
    const items: SessionItem[] = view.items.map((row) => ({
      ...row,
      attemptId: turn.attemptId,
    }));

    if (draw && view.state === "finished") {
      for (const index of [0, 1]) {
        const itemId = `artifact-${String(index)}`;
        items.push({
          itemId,
          attemptId: turn.attemptId,
          kind: "Artifact",
          status: "completed",
          item: {
            _tag: "Artifact",
            id: itemId,
            file: generatedFile(prompt, index),
          },
        });
      }
    }

    const snapshot: SessionView = {
      ...view,
      sessionId,
      turn,
      turns: [...base.turns, turn],
      seq: base.seq + Math.min(view.seq, 4) + (view.end ? 1 : 0),
      items: [...base.items, ...items],
      messages: [
        ...base.messages,
        {
          _tag: "Accepted",
          actor: { _tag: "Person", userId: "demo" },
          delivery: "started",
          command,
        },
      ],
      usage: [
        ...base.usage,
        ...view.usage.map((sample) => ({
          ...sample,
          attemptId: turn.attemptId,
        })),
      ],
    };

    return { after, view: snapshot };
  });
};
