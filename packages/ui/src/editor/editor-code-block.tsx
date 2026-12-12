import type { EditorCodeBlockProps } from "@erbium-ui/react/editor/presets/block";

import {
  CodePanel,
  CodePanelCopyButton,
  CodePanelHeader,
  CodePanelTitle,
} from "#blocks/code-panel";
import { Button } from "#components/button";
import { Icon } from "#components/icon";
import {
  Menu,
  MenuContent,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "#components/menu";
import { codeLanguageIcon } from "#lib/code-language-icon";

const languages = [
  ["", "Plain text"],
  ["bash", "Bash"],
  ["css", "CSS"],
  ["go", "Go"],
  ["html", "HTML"],
  ["js", "JavaScript"],
  ["json", "JSON"],
  ["md", "Markdown"],
  ["py", "Python"],
  ["rust", "Rust"],
  ["sql", "SQL"],
  ["ts", "TypeScript"],
  ["tsx", "TSX"],
  ["yaml", "YAML"],
] as const;

const EditorCodeBlock = ({
  children,
  language,
  code,
  setLanguage,
  readOnly,
}: EditorCodeBlockProps) => {
  const value = language ?? "";
  const title = languages.find(([id]) => id === value)?.[1] ?? value;

  const label = (
    <CodePanelTitle>
      <Icon name={codeLanguageIcon(value)} />
      {title}
    </CodePanelTitle>
  );

  return (
    <CodePanel>
      <div contentEditable={false}>
        <CodePanelHeader>
          {readOnly ? (
            label
          ) : (
            <Menu>
              <MenuTrigger
                aria-label={`Code language, ${title}`}
                render={<Button size="xs" variant="ghost" />}
              >
                {label}
                <Icon name="arrow-down-01" />
              </MenuTrigger>
              <MenuContent align="start">
                <MenuList>
                  <MenuRadioGroup
                    value={value}
                    onValueChange={(next) => {
                      const selected = languages.find(([id]) => id === next);

                      if (selected) {
                        setLanguage(selected[0] || null);
                      }
                    }}
                  >
                    {languages.map(([id, name]) => (
                      <MenuRadioItem key={id} value={id}>
                        <Icon name={codeLanguageIcon(id)} />
                        {name}
                      </MenuRadioItem>
                    ))}
                  </MenuRadioGroup>
                </MenuList>
              </MenuContent>
            </Menu>
          )}
          <CodePanelCopyButton aria-label="Copy code" value={code} />
        </CodePanelHeader>
      </div>
      {children}
    </CodePanel>
  );
};

export { EditorCodeBlock };
