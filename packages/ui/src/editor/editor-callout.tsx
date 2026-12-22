import { calloutTones } from "@erbium-ui/react/editor/blocks";
import type {
  CalloutTone,
  EditorCalloutProps,
} from "@erbium-ui/react/editor/blocks";

import { alertVariants } from "#classes/alert";
import { Button } from "#components/button";
import { Icon } from "#components/icon";
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "#components/menu";
import { cn } from "#lib/utils";

const labels: Record<CalloutTone, string> = {
  error: "Error",
  info: "Info",
  note: "Note",
  success: "Success",
  warning: "Warning",
};

const variantOf = (tone: CalloutTone) =>
  alertVariants[tone === "note" ? "default" : tone];

const ToneIcon = ({ tone }: { tone: CalloutTone }) => {
  const { icon, iconClassName } = variantOf(tone);

  return (
    <span className={cn("contents", iconClassName)}>
      <Icon name={icon} />
    </span>
  );
};

/** A callout drawn as an alert. Its icon chooses the tone while the document can be edited. */
const EditorCallout = ({
  children,
  tone,
  readOnly,
  setTone,
}: EditorCalloutProps) => (
  <div
    className={cn(
      "flex items-start gap-related rounded-lg border px-2.5 py-2",
      variantOf(tone).className
    )}
  >
    <div contentEditable={false} className="flex h-lh items-center">
      {readOnly ? (
        <>
          <ToneIcon tone={tone} />
          <span className="sr-only">{labels[tone]}</span>
        </>
      ) : (
        <Menu>
          <MenuTrigger
            render={<Button size="icon-xs" variant="ghost" />}
            aria-label={`Callout tone, ${labels[tone]}`}
          >
            <ToneIcon tone={tone} />
          </MenuTrigger>
          <MenuContent align="start">
            <MenuRadioGroup
              value={tone}
              onValueChange={(next) => {
                const chosen = calloutTones.find((item) => item === next);

                if (chosen) {
                  setTone(chosen);
                }
              }}
            >
              {calloutTones.map((item) => (
                <MenuRadioItem key={item} value={item}>
                  <ToneIcon tone={item} />
                  {labels[item]}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      )}
    </div>
    <div className="min-w-0 flex-1">{children}</div>
  </div>
);

export { EditorCallout };
