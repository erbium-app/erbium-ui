import type { ShowcaseStory } from "@erbium/showcase/catalog";

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- story args and options hold any value; this only describes them.
export const displayValue = (value: unknown): string => {
  if (value === undefined) {
    return "—";
  }

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- a function arg has no JSON form, so it is named instead.
  if (typeof value === "function") {
    return "Callback";
  }

  return JSON.stringify(value) ?? "—";
};

/** The type shown for a control without listed options. */
const controlType = (
  control: string | false | undefined,
  name: string,
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- a story arg holds any value; only its kind is read.
  value: unknown
): string => {
  switch (control) {
    case "object": {
      return Array.isArray(value) ? "number[]" : "object";
    }

    case "text": {
      return "string";
    }

    case "range": {
      return "number";
    }

    case "":
    case false:
    case undefined: {
      // oxlint-disable-next-line anti-slop/no-runtime-typeof -- the table names the arg's runtime type when its story declares none.
      return name.startsWith("on") ? "callback" : typeof value;
    }

    default: {
      return control;
    }
  }
};

export const controlRows = (story: ShowcaseStory) =>
  [
    ...new Set([
      ...Object.keys(story.argTypes ?? {}),
      ...Object.keys(story.args ?? {}),
    ]),
  ].map((name) => {
    const settings = story.argTypes?.[name];
    const value = story.args?.[name];
    const declared = settings?.control;
    const config = declared instanceof Object ? declared : undefined;
    const control = declared instanceof Object ? declared.type : declared;
    const options = settings?.options?.map(displayValue).join(" | ") ?? "";

    return {
      constraints: config,
      description: settings?.description,
      options: settings?.options,
      type: options === "" ? controlType(control, name, value) : options,
      control,
      name,
      value,
    };
  });
