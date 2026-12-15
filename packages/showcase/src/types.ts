/* oxlint-disable anti-slop/no-unsafe-dictionary-type -- These mirror Storybook's open-ended `parameters` and `argTypes` bags, which carry any addon's keys. */
import type { ComponentType, ReactNode } from "react";

type StoryArgs<T> = T extends { component: infer C }
  ? StoryArgs<C>
  : T extends ComponentType<infer P>
    ? P
    : T;

export interface Meta<T = unknown> {
  component?: T;
  tags?: string[];
  parameters?: Record<string, unknown>;
}

export interface StoryObj<T = Record<string, unknown>> {
  name?: string;
  args?: Partial<StoryArgs<T>>;
  argTypes?: Record<string, unknown>;
  parameters?: Record<string, unknown>;
  render: (args: StoryArgs<T>) => ReactNode;
}
