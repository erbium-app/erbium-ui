import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import * as React from "react";

import { skeletonIgnore } from "#lib/skeleton-hints";

/** How the light travels: two trails down both sides, or one round the whole rim. */
type BorderBeamEffect = "sweep" | "orbit";

/** Whether the light runs once and rests, repeats, or fades out and stops. */
type BorderBeamPlayback = "once" | "loop" | "stopped";

type BorderBeamProps = Omit<React.ComponentProps<"span">, "children"> & {
  /**
   * `sweep` starts two trails at the top and bottom centres and runs each half way round,
   * twice, so the light circles the rim once. `orbit` runs one trail round the whole rim.
   * @default "sweep"
   */
  effect?: BorderBeamEffect;
  /**
   * `once` plays one run (two sweeps, or one orbit lap) and fades to rest, `loop` repeats
   * until changed, and `stopped` fades out where the light is. Mounting, or leaving `stopped`, starts a run.
   * Change the element's `key` to replay a finished run.
   * @default "once"
   */
  playback?: BorderBeamPlayback;
};

const sides = ["top", "right", "bottom", "left"] as const;

/**
 * Light that travels along the rim of the positioned surface it is placed in. It is
 * decorative: it takes no space or pointer input, and is hidden from assistive technology.
 */
const BorderBeam = ({
  className,
  effect = "sweep",
  playback = "once",
  ref,
  ...props
}: BorderBeamProps) => {
  const rootRef = React.useRef<HTMLSpanElement>(null);

  // The run that is playing, or that a stop is fading out. Trails remount when a new run
  // starts, which restarts their animations, but not when it stops or on other renders.
  const [run, setRun] = React.useState<Exclude<BorderBeamPlayback, "stopped">>(
    playback === "stopped" ? "once" : playback
  );

  if (playback !== "stopped" && playback !== run) {
    setRun(playback);
  }

  // CSS cannot read the host's border width, which sits between the overlay's containing
  // block and the visible rim. Read it once as a run starts and hand it to the stylesheet;
  // radius, corner shape and size are inherited or follow the host without measuring.
  React.useLayoutEffect(() => {
    const root = rootRef.current;
    const host = root?.parentElement;

    if (!(root && host) || playback === "stopped") {
      return;
    }

    const style = getComputedStyle(host);

    for (const side of sides) {
      root.style.setProperty(
        `--border-beam-border-${side}`,
        style.getPropertyValue(`border-${side}-width`) || "0px"
      );
    }
  }, [playback]);

  return (
    <span
      aria-hidden="true"
      data-slot="border-beam"
      data-effect={effect}
      data-playback={playback}
      {...skeletonIgnore}
      className={className}
      ref={useMergedRefs(ref, rootRef)}
      {...props}
    >
      <span data-slot="border-beam-light">
        {effect === "sweep" ? (
          <React.Fragment key={`sweep-${run}`}>
            <span data-slot="border-beam-trail" data-start="top" />
            <span data-slot="border-beam-trail" data-start="bottom" />
          </React.Fragment>
        ) : (
          <span
            key={`orbit-${run}`}
            data-slot="border-beam-trail"
            data-start="top"
          />
        )}
      </span>
    </span>
  );
};

/**
 * Laps the rim while `active`, such as while a file uploads, then fades where it is once the work
 * settles. It never mounts for a surface that was never active, so a finished one shows no light.
 */
const ActivityBeam = ({ active }: { active: boolean }) => {
  const [shown, setShown] = React.useState(active);

  if (active && !shown) {
    setShown(true);
  }

  return shown ? (
    <BorderBeam effect="orbit" playback={active ? "loop" : "stopped"} />
  ) : null;
};

export { ActivityBeam, BorderBeam };

export type { BorderBeamEffect, BorderBeamPlayback, BorderBeamProps };
