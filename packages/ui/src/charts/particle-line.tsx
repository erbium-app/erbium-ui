import { ParticleLine as Primitive } from "@erbium-ui/react/chart";
import type { ParticleLineProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const ParticleLine = (props: ParticleLineProps) => (
  <Primitive
    {...props}
    data-slot="particle-line"
    className={cn("erbium-chart", props.className)}
  />
);

export type { ParticleLineProps } from "@erbium-ui/react/chart";
