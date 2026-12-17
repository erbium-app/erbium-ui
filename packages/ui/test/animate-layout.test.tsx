import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
} from "#components/input-group";
import { animateHeight } from "#lib/animate-layout";

/*
 * jsdom does no layout, so elements take their height from `data-height` and a parent adds up its
 * children. The animations themselves are recorded, not played.
 */
const heightOf = (element: Element): number =>
  element instanceof HTMLElement && element.dataset.height !== undefined
    ? Number(element.dataset.height)
    : [...element.children].reduce((sum, child) => sum + heightOf(child), 0);

const createAnimation = () =>
  Object.assign(new EventTarget(), {
    cancel: vi.fn<() => void>(),
    finish: vi.fn<() => void>(),
  });

const animate =
  vi.fn<(keyframes: Keyframe[]) => ReturnType<typeof createAnimation>>();

const observers = new Set<() => void>();

/** The browser reporting sizes, as it does after layout. */
const layOut = () => {
  for (const report of observers) {
    report();
  }
};

/** Mutations are delivered in a microtask. */
const delivered = async () => {
  await Promise.resolve();
};

/** How far each change held the element's end back, and how many clipped it. */
const eased = () => {
  const starts = animate.mock.calls.map(([frames]) => frames[0] ?? {});

  return {
    clips: starts.filter(({ clipPath }) => clipPath !== undefined).length,
    margins: starts.flatMap(({ marginBlockEnd }) => marginBlockEnd ?? []),
  };
};

const mount = (children: ReactNode) => {
  render(
    <div id="field" ref={animateHeight}>
      {children}
    </div>
  );
  layOut();
};

const find = (selector: string) => {
  const element = document.querySelector<HTMLElement>(selector);

  if (!element) {
    throw new Error(`Missing ${selector}`);
  }

  return element;
};

const setHeight = (selector: string, height: number) => {
  find(selector).dataset.height = String(height);
};

const addError = () => {
  const error = document.createElement("p");
  error.dataset.height = "20";
  find("#field").append(error);
};

const textarea = <textarea id="control" data-height="64" />;

const editor = (
  <div
    id="control"
    contentEditable
    suppressContentEditableWarning
    data-height="64"
  />
);

const composer = (
  <InputGroup>
    <div id="attachments" data-height="0" />
    {editor}
    <InputGroupAddon align="block-end" data-height="40">
      <InputGroupButton>Send</InputGroupButton>
    </InputGroupAddon>
  </InputGroup>
);

describe("a box with animated height", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        readonly report: () => void;

        constructor(report: () => void) {
          this.report = report;
        }

        observe() {
          observers.add(this.report);
        }

        disconnect() {
          observers.delete(this.report);
        }
      }
    );

    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function rect(this: Element) {
        return new DOMRect(0, 0, 100, heightOf(this));
      }
    );

    animate.mockReturnValue(createAnimation());
    Object.assign(Element.prototype, { animate });
  });

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "animate");
    observers.clear();
    animate.mockReset();
    vi.restoreAllMocks();
  });

  it("eases and reveals what appears around a control", async () => {
    mount(composer);
    addError();
    await delivered();

    expect(eased()).toStrictEqual({ clips: 1, margins: ["-20px"] });
  });

  it.each([
    ["a textarea", textarea],
    ["an editor", editor],
    ["a composer", composer],
  ])("lets %s grow and shrink at once", async (_name, control) => {
    mount(control);

    setHeight("#control", 88);
    await delivered();
    setHeight("#control", 112);
    await delivered();
    setHeight("#control", 64);
    await delivered();

    expect(animate).not.toHaveBeenCalled();
  });

  it("never clips a composer's toolbar, whatever grows in its frame", async () => {
    mount(composer);
    setHeight("#attachments", 56);
    await delivered();
    setHeight("#control", 88);
    find("button").toggleAttribute("disabled", true);
    await delivered();

    expect(animate).not.toHaveBeenCalled();
  });

  it("eases only the error when the control grows with it", async () => {
    mount(composer);
    setHeight("#control", 88);
    addError();
    await delivered();

    expect(eased()).toStrictEqual({ clips: 1, margins: ["-20px"] });
  });

  it("holds no space for growth the layout absorbed", async () => {
    mount(textarea);
    setHeight("#field", 100);
    layOut();
    await delivered();
    animate.mockClear();
    setHeight("#control", 88);
    await delivered();

    expect(animate).not.toHaveBeenCalled();
  });

  it("eases a change that shows a control", async () => {
    mount(
      <>
        <p data-height="20" />
        <textarea id="control" data-height="0" />
      </>
    );
    setHeight("#control", 64);
    await delivered();

    expect(eased()).toStrictEqual({ clips: 1, margins: ["-64px"] });
  });
});
