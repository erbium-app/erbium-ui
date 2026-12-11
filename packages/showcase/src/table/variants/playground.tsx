import { PlaygroundTable } from "#table/helpers.tsx";
import type { PlaygroundArgs } from "#table/helpers.tsx";

export const defaultProps = {
  caption: "Example data",
  rows: 3,
} satisfies PlaygroundArgs;

export default function TablePlaygroundExample(
  args: PlaygroundArgs = defaultProps
) {
  return <PlaygroundTable {...args} />;
}
