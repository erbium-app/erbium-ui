import type { IconName } from "@erbium-ui/icons";
import { nativeIcons } from "@erbium-ui/icons/native";
import type { IconNode } from "@erbium-ui/icons/native";
import * as React from "react";
import {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Mask,
  Path,
  Polygon,
  Polyline,
  RadialGradient,
  Rect,
  Stop,
  Svg,
} from "react-native-svg";
import type { SvgProps } from "react-native-svg";
import { withUniwind } from "uniwind";

import { IconClassContext, TextClassContext } from "#components/text-scope";
import { cn } from "#lib/utils";

const StyledSvg = withUniwind(Svg, {
  color: { fromClassName: "className", styleProperty: "color" },
  height: { fromClassName: "className", styleProperty: "height" },
  style: { fromClassName: "className" },
  width: { fromClassName: "className", styleProperty: "width" },
});

const elements: Record<
  string,
  // oxlint-disable-next-line typescript/no-explicit-any -- the props come from icon data checked when the icons are generated.
  React.ComponentType<any>
  // oxlint-disable-next-line anti-slop/no-known-value-widening -- the tag comes from icon data, which may name any element.
> = {
  circle: Circle,
  clipPath: ClipPath,
  defs: Defs,
  ellipse: Ellipse,
  g: G,
  line: Line,
  linearGradient: LinearGradient,
  mask: Mask,
  path: Path,
  polygon: Polygon,
  polyline: Polyline,
  radialGradient: RadialGradient,
  rect: Rect,
  stop: Stop,
};

const draw = (nodes: readonly IconNode[]): React.ReactNode =>
  nodes.map(([tag, props, children], index) => {
    const Element = elements[tag];

    return Element === undefined ? null : (
      // oxlint-disable-next-line react/no-array-index-key, react-doctor/no-array-index-as-key -- an icon's nodes never change order.
      <Element key={index} {...props}>
        {children.length === 0 ? null : draw(children)}
      </Element>
    );
  });

interface IconProps extends Omit<
  SvgProps,
  "children" | "className" | "viewBox"
> {
  className?: string | undefined;
  name: IconName;
}

/**
 * Draws an icon of the Erbium set, or one the app adds with `@erbium-ui/icons/metro`. It takes the
 * colour of the text around it and the size of the control it is in. Screen readers skip it unless
 * it has an `aria-label`.
 */
const Icon = ({ className, name, ...props }: IconProps) => {
  const { children, props: root, viewBox } = nativeIcons[name];
  const labelled = props["aria-label"] !== undefined;

  return (
    <StyledSvg
      {...root}
      accessibilityElementsHidden={!labelled}
      accessible={labelled}
      importantForAccessibility={labelled ? "yes" : "no-hide-descendants"}
      viewBox={viewBox}
      {...props}
      className={cn(
        "size-4 shrink-0",
        React.useContext(TextClassContext),
        React.useContext(IconClassContext),
        className
      )}
    >
      {draw(children)}
    </StyledSvg>
  );
};

export { Icon };

export type { IconProps };
