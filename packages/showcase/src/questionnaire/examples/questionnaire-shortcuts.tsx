import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireItem,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@erbium/ui/components/questionnaire";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui/components/select";
import { toast } from "@erbium/ui/components/toast";
import * as React from "react";

import { getFormValue } from "../../form/examples/form-value";

const items = [
  {
    choices: [{ value: "inspect" }, { value: "tests" }, { value: "patch" }],
    name: "action",
    required: true,
  },
] as const;

const shortcutStyles = [
  { label: "No shortcuts", value: "none" },
  { label: "Letters", value: "letters" },
  { label: "Numbers", value: "numbers" },
];

type ShortcutMode = React.ComponentProps<typeof Questionnaire>["shortcuts"];

export default function QuestionnaireShortcutsExample() {
  const [shortcuts, setShortcuts] = React.useState<ShortcutMode>("letters");

  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const action = getFormValue(new FormData(event.currentTarget), "action");

    toast.add({
      description: `Action: ${action ?? "None"} · Shortcuts: ${shortcuts ?? "none"}`,
      title: "Next action selected",
    });
  };

  return (
    <div className="relative mx-auto flex h-full w-full max-w-md flex-col">
      <Select
        items={shortcutStyles}
        value={shortcuts ?? "none"}
        onValueChange={(value) => {
          setShortcuts(
            value === "letters" || value === "numbers" ? value : undefined
          );
        }}
      >
        <SelectTrigger
          size="sm"
          aria-label="Shortcut style"
          className="absolute inset-e-0 top-0"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {shortcutStyles.map((style) => (
            <SelectItem key={style.value} value={style.value}>
              {style.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Questionnaire
        className="mt-auto"
        items={items}
        shortcuts={shortcuts}
        onSubmit={handleSubmit}
      >
        <QuestionnaireItem name="action">
          <QuestionnaireTitle>
            What should the agent do next?
          </QuestionnaireTitle>
          <QuestionnaireDescription>
            Use the displayed shortcut or navigate with the keyboard.
          </QuestionnaireDescription>
          <QuestionnaireChoices>
            <QuestionnaireChoice value="inspect">
              Inspect the implementation
            </QuestionnaireChoice>
            <QuestionnaireChoice value="tests">
              Run the relevant tests
            </QuestionnaireChoice>
            <QuestionnaireChoice value="patch">
              Prepare the patch
            </QuestionnaireChoice>
          </QuestionnaireChoices>
          <QuestionnaireError />
        </QuestionnaireItem>

        <QuestionnaireActions>
          <QuestionnaireSubmit>Confirm action</QuestionnaireSubmit>
        </QuestionnaireActions>
      </Questionnaire>
    </div>
  );
}
