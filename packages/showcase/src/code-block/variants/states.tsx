import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFileName,
  CodeBlockHeader,
  CodeBlockIcon,
  CodeBlockTitle,
} from "@erbium/ui/blocks/code-block";

export default function CodeBlockStatesExample() {
  return (
    <div className="grid w-full max-w-xl gap-group">
      <CodeBlock code="" title="Empty source" />
      <CodeBlock
        code="An unsupported language remains readable and copyable."
        language="unknown-language"
      />
      <CodeBlock
        code="This source remains copyable with a custom header."
        title="Custom header"
      >
        <CodeBlockHeader>
          <CodeBlockTitle>
            <CodeBlockIcon />
            <CodeBlockFileName>Custom header</CodeBlockFileName>
          </CodeBlockTitle>
        </CodeBlockHeader>
        <CodeBlockActions>
          <CodeBlockCopyButton />
        </CodeBlockActions>
        <CodeBlockContent />
      </CodeBlock>
    </div>
  );
}
