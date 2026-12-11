import { SkeletonProvider } from "@erbium/ui/components/skeleton";
import type { SkeletonReveal } from "@erbium/ui/components/skeleton";

import { defaultLatency } from "#loading.tsx";
import SkeletonDemo from "#skeleton/examples/skeleton-demo.tsx";

interface PlaygroundArgs {
  latency: number;
  reveal: SkeletonReveal;
}

export const defaultProps = {
  latency: defaultLatency,
  reveal: "smart",
} satisfies PlaygroundArgs;

export default function SkeletonPlaygroundExample({
  latency,
  reveal,
}: PlaygroundArgs = defaultProps) {
  return (
    <SkeletonProvider reveal={reveal}>
      <SkeletonDemo key={reveal} latency={latency} />
    </SkeletonProvider>
  );
}
