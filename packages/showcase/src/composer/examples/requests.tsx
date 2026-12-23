import {
  Approval,
  ApprovalActions,
  ApprovalCommand,
  ApprovalDescription,
  ApprovalTitle,
} from "@erbium/ui/blocks/approval";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireItem,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@erbium/ui/components/questionnaire";
import { useCallback, useId, useState } from "react";

interface Request {
  id: string;
  kind: "approval" | "question";
}

const pending: Request[] = [
  { id: "install", kind: "approval" },
  { id: "router", kind: "question" },
];

const questions = [
  {
    choices: [{ value: "keep" }, { value: "replace" }],
    name: "loader",
    required: true,
  },
] as const;

const Install = ({ onAnswer }: { onAnswer: () => void }) => (
  <Approval>
    <ApprovalTitle>
      <Icon name="shield-alert" />
      Run a command?
    </ApprovalTitle>
    <ApprovalDescription>
      It installs a package in acme/website.
    </ApprovalDescription>
    <ApprovalCommand>pnpm add @tanstack/react-router</ApprovalCommand>
    <ApprovalActions>
      <Button size="sm" variant="ghost" hotkey="Escape" onClick={onAnswer}>
        Deny
      </Button>
      <Button
        size="sm"
        variant="outline"
        hotkey="Mod+Shift+Enter"
        onClick={onAnswer}
      >
        Always allow
      </Button>
      <Button size="sm" hotkey="Mod+Enter" onClick={onAnswer}>
        Allow once
      </Button>
    </ApprovalActions>
  </Approval>
);

const Loader = ({ onAnswer }: { onAnswer: () => void }) => {
  const titleId = useId();

  return (
    <Questionnaire
      defaultItem="loader"
      items={questions}
      shortcuts="numbers"
      onSubmit={(event) => {
        event.preventDefault();
        onAnswer();
      }}
    >
      <QuestionnaireItem name="loader" aria-labelledby={titleId}>
        <QuestionnaireTitle id={titleId} className="text-control">
          What should happen to the old loader?
        </QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="keep">
            Keep it for now
          </QuestionnaireChoice>
          <QuestionnaireChoice value="replace">Remove it</QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnaireSubmit size="sm">Answer</QuestionnaireSubmit>
      </QuestionnaireActions>
    </Questionnaire>
  );
};

const useExampleRequests = () => {
  const [requests, setRequests] = useState<readonly Request[]>([]);

  const answer = (id: string) => {
    setRequests((current) => current.filter((request) => request.id !== id));
  };

  return {
    requests,
    ask: useCallback(() => {
      setRequests(pending);

      return true;
    }, []),
    renderRequest: ({ id, kind }: Request) => {
      const Form = kind === "approval" ? Install : Loader;

      return (
        <Form
          onAnswer={() => {
            answer(id);
          }}
        />
      );
    },
  };
};

export { useExampleRequests };
