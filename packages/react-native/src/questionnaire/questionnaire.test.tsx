import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { Questionnaire } from "./index";
import type { QuestionnaireAnswers, QuestionnaireRootProps } from "./index";

const items = [
  { name: "plan", required: true },
  { name: "tools" },
  { name: "size", required: true },
];

const example = (props: Partial<QuestionnaireRootProps> = {}) => (
  <Questionnaire.Root items={items} {...props}>
    {items.map(({ name }) => (
      <Questionnaire.Item key={name} multiple={name === "tools"} name={name}>
        <Questionnaire.Title>{name}</Questionnaire.Title>
        <Questionnaire.Choices>
          {["a", "b"].map((value) => (
            <Questionnaire.Choice key={value} value={value}>
              <Text>{value}</Text>
            </Questionnaire.Choice>
          ))}
          <Questionnaire.Input aria-label="Other" />
        </Questionnaire.Choices>
        <Questionnaire.Error />
      </Questionnaire.Item>
    ))}
    <Questionnaire.Previous aria-label="Back" />
    <Questionnaire.Skip aria-label="Skip" />
    <Questionnaire.Next aria-label="Next" />
  </Questionnaire.Root>
);

const press = async (role: "button" | "checkbox" | "radio", name: string) => {
  await fireEvent.press(screen.getByRole(role, { name }));
};

const submitMock = () => jest.fn<(answers: QuestionnaireAnswers) => void>();

describe("Questionnaire", () => {
  it("keeps an unanswered question until it is answered", async () => {
    await render(example());

    expect(screen.queryByRole("button", { name: "Skip" })).toBeNull();

    await press("button", "Next");

    expect(screen.getByText("Choose an answer to continue.")).toBeTruthy();

    await press("radio", "a");

    expect(screen.queryByText("Choose an answer to continue.")).toBeNull();

    await press("button", "Next");

    expect(screen.getByText("tools")).toBeTruthy();
  });

  it("submits choices and written answers, without skipped ones", async () => {
    const onSubmit = submitMock();
    await render(example({ onSubmit }));

    await press("radio", "a");
    await fireEvent.changeText(screen.getByLabelText("Other"), "mine");

    expect(screen.getByRole("radio", { name: "a" })).not.toBeChecked();

    await press("button", "Next");
    await press("checkbox", "a");
    await press("button", "Skip");
    await press("radio", "b");
    await press("button", "Next");

    expect(onSubmit.mock.lastCall?.[0]).toStrictEqual({
      plan: { choices: [], text: "mine" },
      size: { choices: ["b"], text: "" },
      tools: { choices: [], text: "" },
    });
  });

  it("chooses several, and keeps answers while moving back", async () => {
    await render(example({ defaultItem: "tools" }));
    await press("checkbox", "a");
    await press("checkbox", "b");
    await press("button", "Back");

    expect(screen.getByText("plan")).toBeTruthy();

    await press("radio", "b");
    await press("button", "Next");

    expect(screen.getByRole("checkbox", { name: "a" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "b" })).toBeChecked();
  });

  it("leaves disabled questions out, and returns to one that failed", async () => {
    const onSubmit = jest.fn(() => ({ issues: { plan: ["Taken"] } }));

    await render(
      example({
        items: [items[0], { disabled: true, name: "tools" }, items[2]].flatMap(
          (item) => item ?? []
        ),
        onSubmit,
      })
    );
    await press("radio", "a");
    await press("button", "Next");
    await press("radio", "a");
    await press("button", "Next");

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByText("plan")).toBeTruthy();
  });
});
