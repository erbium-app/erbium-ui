import type { EditorCodeBlockProps } from "@erbium-ui/react/editor/presets/block";

import {
  CodePanel,
  CodePanelCopyButton,
  CodePanelHeader,
  CodePanelTitle,
} from "#blocks/code-panel";
import { buttonVariants } from "#classes/button";
import { Icon } from "#components/icon";
import {
  Select,
  SelectContent,
  SelectEmpty,
  SelectItem,
  SelectList,
  SelectSearch,
  SelectTrigger,
  SelectValue,
} from "#components/select";
import { codeLanguageIcon } from "#lib/code-language-icon";

// Plain text has no language id, and a select value cannot be empty text.
const plainText = "plain";

const languages = [
  [plainText, "Plain text"],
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

const languageItems = languages.map(([value, label]) => ({ label, value }));

const EditorCodeBlock = ({
  children,
  language,
  code,
  setLanguage,
  readOnly,
}: EditorCodeBlockProps) => {
  const value = language ?? plainText;
  const title = languages.find(([id]) => id === value)?.[1] ?? value;

  const label = (
    <CodePanelTitle>
      <Icon name={codeLanguageIcon(value === plainText ? "" : value)} />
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
            <Select
              searchable
              items={languageItems}
              value={value}
              onValueChange={(next) => {
                if (next !== null) {
                  setLanguage(next === plainText ? null : next);
                }
              }}
            >
              <SelectTrigger
                aria-label={`Code language, ${title}`}
                className={buttonVariants({ size: "xs", variant: "ghost" })}
              >
                <SelectValue>{label}</SelectValue>
              </SelectTrigger>
              <SelectContent align="start">
                <SelectSearch aria-label="Search languages" />
                <SelectEmpty>No languages found.</SelectEmpty>
                <SelectList>
                  {languages.map(([id, name]) => (
                    <SelectItem key={id} value={id} label={name}>
                      <Icon
                        name={codeLanguageIcon(id === plainText ? "" : id)}
                      />
                      {name}
                    </SelectItem>
                  ))}
                </SelectList>
              </SelectContent>
            </Select>
          )}
          <CodePanelCopyButton aria-label="Copy code" value={code} />
        </CodePanelHeader>
      </div>
      {children}
    </CodePanel>
  );
};

export { EditorCodeBlock };
