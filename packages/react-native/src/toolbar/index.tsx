import * as React from "react";

import { Button as ButtonPrimitive } from "#button/index";
import type { ButtonProps } from "#button/index";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type { ViewPartProps, StateValues } from "#internal/part";
import { Separator as SeparatorPrimitive } from "#separator/index";
import type { SeparatorProps } from "#separator/index";

interface ToolbarState extends StateValues {
  disabled: boolean;
  orientation: "horizontal" | "vertical";
}

interface ToolbarRootProps extends ViewPartProps<ToolbarState> {
  /** Disables every button inside. @default false */
  disabled?: boolean | undefined;
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical" | undefined;
}

interface ToolbarGroupProps extends ViewPartProps<ToolbarState> {
  /** Disables every button of the group. @default false */
  disabled?: boolean | undefined;
}

type ToolbarButtonProps = ButtonProps;

type ToolbarSeparatorProps = SeparatorProps;

const [Context, useToolbar] = createPartContext<ToolbarState>("Toolbar.Root");

const Root = ({
  disabled = false,
  orientation = "horizontal",
  ...props
}: ToolbarRootProps) => {
  const state = React.useMemo(
    () => ({ disabled, orientation }),
    [disabled, orientation]
  );

  return (
    <Context.Provider value={state}>
      <Part as="view" own={{ role: "toolbar" }} props={props} state={state} />
    </Context.Provider>
  );
};

const Group = ({ disabled = false, ...props }: ToolbarGroupProps) => {
  const toolbar = useToolbar("Toolbar.Group");
  const { orientation } = toolbar;
  const isDisabled = disabled || toolbar.disabled;

  const state = React.useMemo(
    () => ({ disabled: isDisabled, orientation }),
    [isDisabled, orientation]
  );

  return (
    <Context.Provider value={state}>
      <Part as="view" own={{ role: "group" }} props={props} state={state} />
    </Context.Provider>
  );
};

const Button = ({ disabled = false, ...props }: ToolbarButtonProps) => {
  const toolbar = useToolbar("Toolbar.Button");

  return <ButtonPrimitive disabled={disabled || toolbar.disabled} {...props} />;
};

/** A line across the toolbar, so upright in a horizontal one. */
const Separator = (props: ToolbarSeparatorProps) => {
  const { orientation } = useToolbar("Toolbar.Separator");

  return (
    <SeparatorPrimitive
      orientation={orientation === "horizontal" ? "vertical" : "horizontal"}
      {...props}
    />
  );
};

/** A row of related actions. */
const Toolbar = { Button, Group, Root, Separator };

export { Toolbar };

export type {
  ToolbarButtonProps,
  ToolbarGroupProps,
  ToolbarRootProps,
  ToolbarSeparatorProps,
  ToolbarState,
};
