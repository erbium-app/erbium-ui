import { ButtonShortcut } from "@erbium/ui/components/button";
import { DirectionProvider } from "@erbium/ui/components/direction";
import { StatefulButton } from "@erbium/ui/components/stateful-button";

import { AsyncStatefulButton } from "#stateful-button/examples/stateful-button-demo.tsx";

export default function StatefulButtonDirectionsExample() {
  return (
    <div className="flex flex-col gap-group">
      {(["ltr", "rtl"] as const).map((direction) => {
        const isRtl = direction === "rtl";
        const label = isRtl ? "حفظ" : "Save";
        const successLabel = isRtl ? "تم الحفظ" : "Saved";

        return (
          <DirectionProvider direction={direction} key={direction}>
            <div dir={direction} className="rounded-lg border p-4">
              <p className="mb-3 text-caption font-medium">
                {isRtl ? "RTL" : "LTR"}
              </p>
              <div className="flex flex-wrap gap-related">
                <AsyncStatefulButton successLabel={successLabel}>
                  {label}
                </AsyncStatefulButton>
                <StatefulButton successLabel={successLabel} variant="outline">
                  {label}
                  <ButtonShortcut hotkey="Mod+S" />
                </StatefulButton>
                <StatefulButton state="loading" successLabel={successLabel}>
                  {label}
                  <ButtonShortcut hotkey="Mod+S" />
                </StatefulButton>
                <StatefulButton state="success" successLabel={successLabel}>
                  {label}
                  <ButtonShortcut hotkey="Mod+S" />
                </StatefulButton>
                <StatefulButton
                  state="success"
                  successLabel={successLabel}
                  variant="outline"
                >
                  {label}
                </StatefulButton>
              </div>
            </div>
          </DirectionProvider>
        );
      })}
    </div>
  );
}
