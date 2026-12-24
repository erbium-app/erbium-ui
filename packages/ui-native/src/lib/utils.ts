import { createCn } from "cn/config";

const anySurfaceColor = () => true;
const spaceSteps = ["joined", "tight", "related", "group", "section", "page"];

/** Joins class names; a later class replaces an earlier one of the same kind. */
export const cn = createCn({
  extend: {
    classGroups: {
      "control-geometry": [
        "control-size",
        "control-size-sm",
        "control-size-xs",
        "control-size-lg",
      ],
      // Every weight is a family of its own, so a weight replaces the family.
      "font-family": [
        {
          font: [
            "sans",
            "sans-medium",
            "sans-semibold",
            "sans-bold",
            "heading",
            "mono",
            "mono-medium",
          ],
        },
      ],
      "font-size": [
        {
          text: [
            "control",
            "control-sm",
            "metadata",
            "field",
            "display",
            "title",
            "subtitle",
            "body",
            "caption",
          ],
        },
      ],
      gap: [{ gap: spaceSteps }],
      "min-h": [
        {
          "min-h": [
            "control-xs",
            "control-sm",
            "control",
            "control-lg",
            "row",
            "badge",
          ],
        },
      ],
      p: [{ p: ["panel", "panel-sm"] }],
      px: [{ px: ["panel", "related", "control-inset"] }],
      py: [{ py: ["panel", "related", "tight"] }],
      size: [
        {
          size: [
            "control-xs",
            "control-sm",
            "control",
            "control-lg",
            "control-icon",
            "control-icon-sm",
            "control-icon-lg",
            "choice",
          ],
        },
      ],
      surface: [
        {
          surface: [
            "panel",
            "control",
            "field",
            "overlay",
            "modal",
            "flat",
            "frame",
            "well",
            "knob",
            "footer",
            {
              fill: [anySurfaceColor],
              ghost: [anySurfaceColor],
              tag: [anySurfaceColor],
              tint: [anySurfaceColor],
            },
          ],
        },
      ],
    },
  },
});
