/* oxlint-disable anti-slop/no-runtime-typeof, sonarjs/shorthand-property-grouping -- FormData values and the OpenCode request values are read at this UI boundary. */
import type {
  FormAnswer,
  FormInfo,
  PermissionReply,
  PermissionRequest,
} from "@erbium-ui/react/streaming-response";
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
  QuestionnaireDescription,
  QuestionnaireItem,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@erbium/ui/components/questionnaire";
import { useCallback, useState } from "react";

// The two things an OpenCode session asks of a person: a permission request and a form.
type ExampleRequest =
  | { id: string; kind: "permission"; request: PermissionRequest }
  | { form: FormInfo; id: string; kind: "form" };

const sessionID = "ses_showcase";

const pending = [
  {
    id: "per_install",
    kind: "permission",
    request: {
      action: "execute",
      id: "per_install",
      message: "It installs a package in acme/website.",
      resources: ["pnpm add @tanstack/react-router"],
      sessionID,
    },
  },
  {
    form: {
      fields: [
        {
          custom: true,
          description: "The old loader still runs on every route change.",
          key: "loader",
          options: [
            { label: "Keep it for now", value: "keep" },
            { label: "Remove it", value: "replace" },
          ],
          required: true,
          title: "What should happen to the old loader?",
          type: "string",
        },
      ],
      id: "frm_loader",
      metadata: { kind: "question" },
      sessionID,
      title: "Questions",
    },
    id: "frm_loader",
    kind: "form",
  },
] as const satisfies readonly ExampleRequest[];

const Install = ({
  onAnswer,
  request,
}: {
  onAnswer: (reply: PermissionReply) => void;
  request: PermissionRequest;
}) => (
  <Approval>
    <ApprovalTitle>
      <Icon name="shield-alert" />
      Run a command?
    </ApprovalTitle>
    <ApprovalDescription>
      {request.message ?? `It runs ${request.action}.`}
    </ApprovalDescription>
    <ApprovalCommand>{request.resources.join("\n")}</ApprovalCommand>
    <ApprovalActions>
      <Button
        size="sm"
        variant="ghost"
        hotkey="Escape"
        onClick={() => {
          onAnswer("reject");
        }}
      >
        Reject
      </Button>
      <Button
        size="sm"
        variant="outline"
        hotkey="Mod+Shift+Enter"
        onClick={() => {
          onAnswer("always");
        }}
      >
        Always allow
      </Button>
      <Button
        size="sm"
        hotkey="Mod+Enter"
        onClick={() => {
          onAnswer("once");
        }}
      >
        Allow once
      </Button>
    </ApprovalActions>
  </Approval>
);

const Loader = ({
  form,
  onAnswer,
}: {
  form: FormInfo;
  onAnswer: (answer: FormAnswer) => void;
}) => {
  const questions = form.fields.flatMap((field) =>
    field.type === "string" || field.type === "multiselect"
      ? [
          {
            choices: (field.options ?? []).map((option) => ({
              description: option.description,
              label: option.label,
              value: option.value,
            })),
            description: field.description,
            name: field.key,
            required: field.required === true,
            title: field.title ?? field.key,
          },
        ]
      : []
  );

  if (questions.length === 0) {
    return null;
  }

  return (
    <Questionnaire
      defaultItem={questions[0]?.name}
      items={questions.map(({ name, required }) => ({ name, required }))}
      shortcuts="numbers"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const answer: FormAnswer = {};

        const multiple = form.fields.some(
          (field) => field.type === "multiselect"
        );

        for (const field of form.fields) {
          if (field.type === "multiselect") {
            const values = data
              .getAll(field.key)
              .filter((value): value is string => typeof value === "string");

            if (values.length > 0) {
              answer[field.key] = values;
            }
          } else {
            const value = data.get(field.key);

            if (typeof value === "string" && value !== "") {
              answer[field.key] = value;
            }
          }
        }

        if (multiple || Object.keys(answer).length > 0) {
          onAnswer(answer);
        }
      }}
    >
      {questions.map(({ choices, description, name, title }) => (
        <QuestionnaireItem
          key={name}
          name={name}
          aria-labelledby={`${name}-title`}
        >
          <QuestionnaireTitle id={`${name}-title`} className="text-control">
            {title}
          </QuestionnaireTitle>
          {description === undefined ? null : (
            <QuestionnaireDescription>{description}</QuestionnaireDescription>
          )}
          <QuestionnaireChoices>
            {choices.map((choice) => (
              <QuestionnaireChoice key={choice.value} value={choice.value}>
                {choice.label}
              </QuestionnaireChoice>
            ))}
          </QuestionnaireChoices>
        </QuestionnaireItem>
      ))}
      <QuestionnaireActions>
        <QuestionnaireSubmit size="sm">Answer</QuestionnaireSubmit>
      </QuestionnaireActions>
    </Questionnaire>
  );
};

const useExampleRequests = () => {
  const [requests, setRequests] = useState<readonly ExampleRequest[]>([]);

  const answer = useCallback((id: string) => {
    setRequests((current) => current.filter((request) => request.id !== id));
  }, []);

  const permissions = requests.flatMap((request) =>
    request.kind === "permission" ? [request.request] : []
  );

  const forms = requests.flatMap((request) =>
    request.kind === "form" ? [request.form] : []
  );

  return {
    forms,
    permissions,
    requests,
    ask: useCallback(() => {
      setRequests(pending);

      return true;
    }, []),
    renderRequest: (request: ExampleRequest) => {
      if (request.kind === "permission") {
        return (
          <Install
            request={request.request}
            onAnswer={() => {
              answer(request.id);
            }}
          />
        );
      }

      return (
        <Loader
          form={request.form}
          onAnswer={() => {
            answer(request.id);
          }}
        />
      );
    },
  };
};

export { useExampleRequests };

export type { ExampleRequest };
