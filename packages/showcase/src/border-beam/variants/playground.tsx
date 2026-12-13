import { BorderBeam } from "@erbium/ui/blocks/border-beam";
import type * as React from "react";

export const defaultProps = {
  effect: "sweep",
  playback: "loop",
} satisfies React.ComponentProps<typeof BorderBeam>;

export default function BorderBeamPlaygroundExample(
  args: React.ComponentProps<typeof BorderBeam> = defaultProps
) {
  return (
    <div className="relative w-72 rounded-xl surface-panel p-panel text-caption">
      Draft saved
      <BorderBeam {...args} />
    </div>
  );
}
