import { useComposerTools } from "@erbium-ui/react/composer";
import type { ComposerShortcut } from "@erbium-ui/react/composer";
import { useRef } from "react";

import { Icon } from "#components/icon";
import { InputGroupButton } from "#components/input-group";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuList,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "#components/menu";

const labels = {
  trigger: "Add to prompt",
  files: "Images and files",
  commands: "Commands",
  context: "Context",
};

const ComposerTools = ({
  labels: overrides,
  fileShortcut,
}: {
  labels?: Partial<typeof labels>;
  fileShortcut?: ComposerShortcut;
}) => {
  const { attach, commands, context, disabled, fileChord } =
    useComposerTools(fileShortcut);

  const text = { ...labels, ...overrides };
  const editing = useRef(false);

  if (!attach && !commands && !context) {
    return null;
  }

  return (
    <Menu
      onOpenChange={(open) => {
        if (open) {
          editing.current = false;
        }
      }}
    >
      <MenuTrigger
        render={<InputGroupButton size="icon-sm" />}
        aria-label={text.trigger}
        disabled={disabled}
      >
        <Icon name="plus" />
      </MenuTrigger>
      <MenuContent side="top" align="start" finalFocus={() => !editing.current}>
        <MenuList>
          {attach && (
            <MenuItem onClick={attach}>
              {text.files}
              {fileChord !== null && <MenuShortcut hotkey={fileChord} />}
            </MenuItem>
          )}
          {attach && (commands ?? context) && <MenuSeparator />}
          {commands && (
            <MenuItem
              onClick={() => {
                editing.current = true;
                commands();
              }}
            >
              {text.commands}
              <MenuShortcut>/</MenuShortcut>
            </MenuItem>
          )}
          {context && (
            <MenuItem
              onClick={() => {
                editing.current = true;
                context();
              }}
            >
              {text.context}
              <MenuShortcut>@</MenuShortcut>
            </MenuItem>
          )}
        </MenuList>
      </MenuContent>
    </Menu>
  );
};

export { ComposerTools };
