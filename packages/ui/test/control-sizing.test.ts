import { describe, expect, it } from "vite-plus/test";

import { buttonVariants } from "#classes/button";
import { checkboxClassName } from "#classes/checkbox";
import { chipVariants } from "#classes/chip";
import {
  controlIconVariants,
  controlSizeVariants,
  triggerVariants,
} from "#classes/control";
import {
  fieldControlVariants,
  fieldGroupVariants,
  inputGroupButtonVariants,
  inputVariants,
} from "#classes/input";
import { radioClassName } from "#classes/radio-group";
import { switchVariants } from "#classes/switch";
import { cn } from "#lib/utils";

describe("shared sizing recipes", () => {
  it("gives every compact control the same geometry and icon step", () => {
    for (const classes of [
      controlSizeVariants({ size: "sm" }),
      buttonVariants({ size: "sm" }),
      triggerVariants({ size: "sm" }),
      fieldControlVariants({ size: "sm" }),
      inputVariants({ size: "sm" }),
    ]) {
      expect(classes).toContain("control-size-sm");
    }

    expect(controlSizeVariants({ size: "sm" })).toContain(
      "size-control-icon-sm"
    );
    expect(triggerVariants({ size: "sm" })).toContain("rounded-button-xs");
    expect(triggerVariants({ size: "sm" })).toContain("size-control-icon-sm");
    expect(inputVariants({ size: "sm" })).toContain("w-full");
  });

  it("keeps icon-only counterparts on the same steps as text controls", () => {
    const steps = [
      ["xs", "size-control-xs", "size-control-icon-sm"],
      ["sm", "size-control-sm", "size-control-icon-sm"],
      ["default", "size-control", "size-control-icon"],
      ["lg", "size-control-lg", "size-control-icon-lg"],
    ] as const;

    for (const [size, box, icon] of steps) {
      const classes = controlIconVariants({ size });

      expect(classes).toContain(box);
      expect(classes).toContain(icon);
    }

    expect(buttonVariants({ size: "icon-sm" })).toContain(
      controlIconVariants({ size: "sm" })
    );
    expect(inputGroupButtonVariants({ size: "icon-xs" })).toContain(
      controlIconVariants({ size: "xs" })
    );
  });

  it("keeps field groups and choice controls on the named ladder", () => {
    const groups = [
      ["sm", "min-h-control-sm"],
      ["default", "min-h-control"],
      ["lg", "min-h-control-lg"],
    ] as const;

    for (const [size, classes] of groups) {
      expect(fieldGroupVariants({ size })).toContain(classes);
    }

    expect(inputGroupButtonVariants({ size: "sm" })).toContain(
      "control-size-sm"
    );
    expect(chipVariants({ size: "lg" })).toContain("min-h-control");
    expect(switchVariants({ size: "sm" })).toContain("w-6");
  });

  it("keeps choice controls' fixed extension off the touch hit area", () => {
    for (const classes of [checkboxClassName, radioClassName]) {
      expect(classes).toContain("touch-target");
      expect(classes).not.toMatch(/(?:^| )after:-inset/u);
    }
  });

  it("lets a later minimum height replace the row height", () => {
    expect(cn("min-h-row", "min-h-control")).toBe("min-h-control");
    expect(cn("min-h-control", "min-h-row")).toBe("min-h-row");
  });
});
