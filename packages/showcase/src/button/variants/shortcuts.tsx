import { Button, ButtonShortcut } from "@erbium/ui/components/button";

import KbdButtonExample from "#kbd/examples/kbd-button";

export default function ButtonShortcutsExample() {
  return (
    <div className="grid gap-group">
      <KbdButtonExample />
      {(["outline", "default"] as const).map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-related">
          {(["xs", "sm", "default", "lg"] as const).map((size) => (
            <Button key={size} size={size} variant={variant}>
              Save
              <ButtonShortcut hotkey="Mod+S" />
            </Button>
          ))}
        </div>
      ))}
    </div>
  );
}
