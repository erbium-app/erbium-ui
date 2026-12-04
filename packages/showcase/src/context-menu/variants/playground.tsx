import { CopyButton, CopyButtonIcon } from "@erbium/ui/blocks/copy-button";
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
} from "@erbium/ui/components/context-menu";
import { MenuItem, MenuList } from "@erbium/ui/components/menu";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  side: Exclude<
    NonNullable<ComponentProps<typeof ContextMenuContent>["side"]>,
    "inline-start" | "inline-end"
  >;
  align: "start" | "center" | "end";
}

export const defaultProps = {
  align: "start",
  side: "bottom",
} satisfies PlaygroundProps;

export default function ContextMenuPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="rounded-xl border border-dashed bg-surface-panel p-8">
        Right click here
      </ContextMenuTrigger>
      <ContextMenuContent side={args.side} align={args.align}>
        <MenuList>
          <CopyButton value="Erbium UI" render={<MenuItem />}>
            <CopyButtonIcon />
            <span>Copy</span>
          </CopyButton>
          <MenuItem>Paste</MenuItem>
        </MenuList>
      </ContextMenuContent>
    </ContextMenu>
  );
}
