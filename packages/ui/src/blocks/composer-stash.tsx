import {
  useComposerAvailability,
  useComposerStash,
} from "@erbium-ui/react/composer";
import type { ComposerStash as Stash } from "@erbium-ui/react/composer";

import { Button } from "#components/button";
import { Icon } from "#components/icon";
import { Kbd } from "#components/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/tooltip";
import { mainChord, useComposerShortcut } from "#lib/use-composer-shortcut";
import type { ComposerShortcut } from "#lib/use-composer-shortcut";
import { cn } from "#lib/utils";

/*
 * Control+S saves the page everywhere but on a Mac, where Option+S types a letter in some
 * languages. Each platform gets the one its browsers leave free.
 */
const stashShortcut: ComposerShortcut = { mac: "Control+S", other: "Alt+S" };

const stashLabels = {
  stashed: "1 stashed",
  restore: "Restore the stashed prompt",
  swap: "Swap with the stashed prompt",
};

type ComposerStashLabels = typeof stashLabels;

interface ComposerStashProps {
  stash: Stash;
  /**
   * Sets the draft aside, or brings back the one set aside. Control+S on a Mac and Alt+S
   * elsewhere by default.
   */
  shortcut?: ComposerShortcut;
  labels?: Partial<ComposerStashLabels>;
  className?: string;
}

/**
 * Lets the reader set the draft aside from the keyboard to write something else first. While one
 * is set aside, a button says so and brings it back. Render it in the root, above the frame.
 */
const ComposerStash = ({
  stash,
  shortcut = stashShortcut,
  labels,
  className,
}: ComposerStashProps) => {
  const { stashed, toggle } = useComposerStash(stash);
  const availability = useComposerAvailability();
  const text = { ...stashLabels, ...labels };
  const empty = availability === "empty";

  useComposerShortcut(shortcut, () => {
    toggle();

    // Never the browser's, even with nothing to set aside.
    return true;
  });

  const chord = stashed ? mainChord(shortcut) : null;

  return (
    <>
      <output className="sr-only">{stashed && text.stashed}</output>
      {stashed && (
        <div className={cn("flex justify-end", className)}>
          <Tooltip>
            <TooltipTrigger
              render={<Button size="xs" variant="ghost" />}
              // A draft being sent, or with a file on its way, cannot change places.
              disabled={
                !empty && availability !== "ready" && availability !== "blocked"
              }
              onClick={() => {
                toggle();
              }}
            >
              <Icon name="archive" />
              {text.stashed}
              {chord !== null && (
                <span aria-hidden className="contents">
                  <Kbd hotkey={chord} />
                </span>
              )}
            </TooltipTrigger>
            <TooltipContent>{empty ? text.restore : text.swap}</TooltipContent>
          </Tooltip>
        </div>
      )}
    </>
  );
};

export { ComposerStash };

export type { ComposerStashLabels, ComposerStashProps };
