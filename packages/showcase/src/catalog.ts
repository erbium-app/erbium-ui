import type { ReactNode } from "react";

// oxlint-disable-next-line anti-slop/no-unsafe-dictionary-type -- each story declares its own args; the docs only pass them back to it.
export type ShowcaseArgs = Record<string, unknown>;

export interface ShowcaseStory {
  name?: string;
  args?: ShowcaseArgs;
  argTypes?: Record<
    string,
    {
      control?:
        | string
        | { type: string; min?: number; max?: number; step?: number }
        | false;
      options?: unknown[];
      description?: string;
    }
  >;
  parameters?: {
    layout?: string;
    docs?: { description?: { story?: string }; source?: { code?: string } };
  };
  render: (args: ShowcaseArgs) => ReactNode;
}

export interface ShowcaseCatalog {
  default: { parameters?: { layout?: string } };
  // oxlint-disable-next-line anti-slop/no-unsafe-dictionary-type -- the other exports are stories, which the docs look up by name and check.
  [name: string]: unknown;
}

const catalogs: Partial<Record<string, () => Promise<ShowcaseCatalog>>> =
  import.meta.glob<ShowcaseCatalog>("./*/catalog.tsx");

export const loadShowcase = async (name: string) => {
  const load = catalogs[`./${name}/catalog.tsx`];

  if (load === undefined) {
    throw new Error(`Missing showcase: ${name}`);
  }

  return await load();
};
