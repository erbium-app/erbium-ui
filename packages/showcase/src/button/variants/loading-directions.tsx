import { Button, ButtonShortcut } from "@erbium/ui/components/button";
import { DirectionProvider } from "@erbium/ui/components/direction";
import { Icon } from "@erbium/ui/components/icon";

import { AsyncButton } from "#button/examples/button-async-demo";

export default function ButtonLoadingDirectionsExample() {
  return (
    <div className="flex flex-col gap-group">
      {(["ltr", "rtl"] as const).map((direction) => {
        const isRtl = direction === "rtl";
        const label = isRtl ? "حفظ" : "Save";
        const successLabel = isRtl ? "تم الحفظ" : "Saved";

        return (
          <DirectionProvider direction={direction} key={direction}>
            <div
              dir={direction}
              className="flex flex-wrap items-center gap-related"
            >
              <AsyncButton successLabel={successLabel}>{label}</AsyncButton>
              <Button state="loading" variant="outline">
                {label}
                <ButtonShortcut hotkey="Mod+S" />
              </Button>
              <Button state="success" successLabel={successLabel}>
                {label}
                <ButtonShortcut hotkey="Mod+S" />
              </Button>
              <Button
                state="loading"
                size="icon"
                aria-label={isRtl ? "تحديث" : "Refresh"}
              >
                <Icon name="arrow-up-01" />
              </Button>
            </div>
          </DirectionProvider>
        );
      })}
    </div>
  );
}
