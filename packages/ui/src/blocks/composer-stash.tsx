import {
  useComposerActions,
  useComposerAvailability,
  useComposerStash,
} from "@erbium-ui/react/composer";
import type { ComposerStash as Stash } from "@erbium-ui/react/composer";
import { useState } from "react";

import { Button } from "#components/button";
import { Icon } from "#components/icon";
import { InputGroupButton } from "#components/input-group";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "#components/item";
import { Kbd } from "#components/kbd";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "#components/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/tooltip";
import { mainChord, useComposerShortcut } from "#lib/use-composer-shortcut";
import type { ComposerShortcut } from "#lib/use-composer-shortcut";

const stashLabels = {
  stash: "Stash prompt",
  stashed: "Stashed prompts",
  restore: "Restore",
  remove: "Remove",
};

type ComposerStashLabels = typeof stashLabels;

interface ComposerStashProps {
  stash: Stash;
  /**
   * Sets the draft aside, and in an empty composer brings the last one back, or lists them when
   * there are several. Mod+S by default.
   */
  shortcut?: ComposerShortcut;
  labels?: Partial<ComposerStashLabels>;
  className?: string;
}

/**
 * Sets the draft aside to write something else first, and lists the ones set aside. Render it in
 * the toolbar.
 */
const ComposerStash = ({
  stash,
  shortcut = "Mod+S",
  labels,
  className,
}: ComposerStashProps) => {
  const { items, restore, remove, stash: setAside } = useComposerStash(stash);

  const { focus } = useComposerActions();
  const empty = useComposerAvailability() === "empty";
  const [open, setOpen] = useState(false);
  const text = { ...stashLabels, ...labels };

  useComposerShortcut(shortcut, () => {
    if (!empty) {
      setAside();
    } else if (items.length > 1) {
      setOpen(true);
    } else {
      restore();
    }

    // Never the browser's Save, even with nothing to set aside.
    return true;
  });

  const chord = mainChord(shortcut);
  const label = items.length > 0 ? text.stashed : text.stash;

  const icon = (
    <>
      <Icon name="archive" />
      {items.length > 0 && (
        <span aria-hidden className="tabular-nums">
          {items.length}
        </span>
      )}
    </>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        {items.length > 0 ? (
          <TooltipTrigger
            render={<PopoverTrigger render={<InputGroupButton size="sm" />} />}
            aria-label={`${label}: ${items.length}`}
            className={className}
          >
            {icon}
          </TooltipTrigger>
        ) : (
          <TooltipTrigger
            render={<InputGroupButton size="icon-sm" disabled={empty} />}
            aria-label={label}
            className={className}
            onClick={() => {
              setAside();
            }}
          >
            {icon}
          </TooltipTrigger>
        )}
        <TooltipContent>
          {label}
          {chord !== null && <Kbd hotkey={chord} />}
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        align="start"
        side="top"
        className="grid w-80 gap-related"
        finalFocus={() => {
          focus();

          return false;
        }}
      >
        <PopoverTitle>{text.stashed}</PopoverTitle>
        <ItemGroup className="max-h-60 overflow-y-auto">
          {items.map((item) => (
            <Item key={item.id} size="xs">
              <ItemContent>
                <ItemTitle dir="auto">{item.text}</ItemTitle>
              </ItemContent>
              <ItemActions>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    // Over unsent text the two change places.
                    if (restore(item.id) || (setAside() && restore(item.id))) {
                      setOpen(false);
                    }
                  }}
                >
                  {text.restore}
                </Button>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={text.remove}
                  onClick={() => {
                    remove(item.id);

                    if (items.length === 1) {
                      setOpen(false);
                    }
                  }}
                >
                  <Icon name="x" />
                </Button>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
        {!empty && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (setAside()) {
                setOpen(false);
              }
            }}
          >
            {text.stash}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
};

export { ComposerStash };

export type { ComposerStashLabels, ComposerStashProps };
