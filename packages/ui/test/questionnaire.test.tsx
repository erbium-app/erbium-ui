import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireError,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnaireTitle,
} from "#components/questionnaire";

const heights = new Map([
  ["first", 100],
  ["second", 200],
]);

const animated: { element: Element; start: Keyframe | undefined }[] = [];

const survey = (item?: string) => (
  <Questionnaire
    items={[{ name: "first" }, { name: "second" }]}
    {...(item === undefined ? {} : { item })}
  >
    {["first", "second"].map((name) => (
      <QuestionnaireItem key={name} name={name}>
        <QuestionnaireTitle>{name}</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="a">{name} answer</QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
    ))}
    <QuestionnaireActions>
      <QuestionnaireNext>Next</QuestionnaireNext>
    </QuestionnaireActions>
  </Questionnaire>
);

const itemNamed = (name: string) =>
  document.querySelector(
    `[data-slot="questionnaire-item"][data-name="${name}"]`
  );

/** The elements whose room eased, with where each started. A fieldset has a 2px margin here. */
const eased = () =>
  animated.filter(({ start }) => start?.marginBlockEnd !== undefined);

describe("a questionnaire", () => {
  beforeEach(() => {
    animated.length = 0;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function rect(this: Element) {
        const shown = !this.hasAttribute("hidden");

        return new DOMRect(
          0,
          0,
          100,
          this instanceof HTMLElement && shown
            ? heights.get(this.dataset.name ?? "")
            : 0
        );
      }
    );
    Object.assign(Element.prototype, {
      animate(this: Element, frames: Keyframe[]) {
        animated.push({ element: this, start: frames[0] });

        return Object.assign(new EventTarget(), { cancel: () => {} });
      },
      getAnimations: () => [],
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "animate");
    Reflect.deleteProperty(Element.prototype, "getAnimations");
    vi.restoreAllMocks();
  });

  it("eases the question, never the form around its actions", async () => {
    render(survey());
    fireEvent.click(screen.getByText("first answer"));
    await act(async () => {
      fireEvent.click(screen.getByText("Next"));
      await Promise.resolve();
    });

    expect(itemNamed("second")?.hasAttribute("hidden")).toBeFalsy();
    expect(eased()).toStrictEqual([
      {
        element: itemNamed("second"),
        start: {
          clipPath: "inset(-100vmax -100vmax 100px -100vmax)",
          marginBlockEnd: "-100px",
          marginInlineEnd: "2px",
        },
      },
    ]);
  });

  it("eases a question set from outside, and shrinks without clipping", () => {
    const { rerender } = render(survey("second"));
    rerender(survey("first"));

    expect(eased()).toStrictEqual([
      {
        element: itemNamed("first"),
        start: { marginBlockEnd: "100px", marginInlineEnd: "2px" },
      },
    ]);
  });

  it("stays still when an error shows", async () => {
    render(survey());
    await act(async () => {
      fireEvent.click(screen.getByText("Next"));
      await Promise.resolve();
    });

    expect(itemNamed("first")?.hasAttribute("hidden")).toBeFalsy();
    expect(eased()).toStrictEqual([]);
  });
});
