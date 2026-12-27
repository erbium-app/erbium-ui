import type { Question, Control } from "@erbium-ui/react/session";
import {
  Approval,
  ApprovalTitle,
  ApprovalActions,
  ApprovalCommand,
} from "@erbium/ui/blocks/approval";
import { Button } from "@erbium/ui/components/button";
import { useCallback, useState } from "react";

const pending: readonly Question[] = [
  {
    _tag: "Approval",
    id: "install",
    prompt: "Run a command?",
    tool: "pnpm add @tanstack/react-router",
  },
  {
    _tag: "Input",
    id: "loader",
    prompt: "What should happen to the old loader?",
    choices: ["Keep it for now", "Remove it"],
    audience: "person",
  },
];

const useExampleRequests = () => {
  const [requests, setRequests] = useState<readonly Question[]>([]);

  const answer = (
    control: Extract<Control, { _tag: "Reply" | "Decision" }>
  ) => {
    setRequests((current) =>
      current.filter((q) => q.id !== control.questionId)
    );
  };

  return {
    requests,
    ask: useCallback(() => {
      setRequests(pending);

      return true;
    }, []),
    renderRequest: (q: Question) => {
      if (
        q._tag !== "Approval" &&
        !(q._tag === "Input" && q.audience === "person")
      ) {
        return null;
      }

      return q._tag === "Approval" ? (
        <Approval>
          <ApprovalTitle>{q.prompt}</ApprovalTitle>
          <ApprovalCommand>{q.tool}</ApprovalCommand>
          <ApprovalActions>
            {[false, true].map((approved) => (
              <Button
                key={String(approved)}
                size="sm"
                onClick={() => {
                  answer({ _tag: "Decision", questionId: q.id, approved });
                }}
              >
                {approved ? "Allow once" : "Reject"}
              </Button>
            ))}
          </ApprovalActions>
        </Approval>
      ) : (
        <div className="grid gap-related">
          <p>{q.prompt}</p>
          {q.choices.map((text) => (
            <Button
              key={text}
              size="sm"
              onClick={() => {
                answer({ _tag: "Reply", questionId: q.id, text });
              }}
            >
              {text}
            </Button>
          ))}
        </div>
      );
    },
  };
};

export { useExampleRequests };
