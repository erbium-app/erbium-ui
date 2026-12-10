import { CodeBlock as UICodeBlock } from "@erbium/ui/blocks/code-block";
import {
  CopyButton,
  CopyButtonIcon,
  CopyButtonLabel,
  CopyButtonLabelIdle,
  CopyButtonLabelCopied,
  CopyButtonLabelError,
} from "@erbium/ui/blocks/copy-button";
import { Link } from "@erbium/ui/components/link";
import {
  Steps,
  StepsContent,
  StepsItem,
  StepsMarker,
} from "@erbium/ui/components/steps";
import {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "@erbium/ui/components/table";
import type { MarkdownDocument } from "@tanstack/markdown";
import { Markdown } from "@tanstack/markdown/react";
import type { MarkdownComponents } from "@tanstack/markdown/react";
import { useCallback } from "react";
import type { ComponentProps, ReactNode } from "react";

import { stepsTag, stepTag } from "@/content/steps";

import { PackageCommand } from "./package-command";
import { PromptBlock } from "./prompt-block";

const MarkdownLink = ({
  href = "",
  children,
  ...props
}: ComponentProps<"a">) => {
  // A heading on this page.
  if (href.startsWith("#")) {
    return (
      <Link {...props} to="." hash={href.slice(1)}>
        {children}
      </Link>
    );
  }

  // A site path. Raw files (llms.txt, index.md, JSON) are served outside the router, so the
  // browser loads them as documents.
  if (href.startsWith("/")) {
    return (
      <Link
        {...props}
        to={href}
        reloadDocument={/\.(?:md|json|txt|xml)$/u.test(href)}
      >
        {children}
      </Link>
    );
  }

  const external = href.startsWith("https:");

  return (
    <Link
      {...props}
      to={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {children}
    </Link>
  );
};

const MarkdownTable = (props: ComponentProps<"table">) => (
  <Table
    {...props}
    className="[&_td]:whitespace-normal [&_th]:whitespace-normal"
    containerProps={{
      "aria-label": "Documentation table",
      className: "not-typeset my-4",
      role: "region",
      tabIndex: 0,
    }}
  />
);

const shellLanguages = new Set(["bash", "sh", "shell", "zsh"]);

const isCodeText = (value: ReactNode): value is string =>
  typeof value === "string";

const MarkdownCode = ({
  children,
  className,
  ...props
}: ComponentProps<"code">) => {
  if (className?.startsWith("language-") === true && isCodeText(children)) {
    const language = className.slice(9);

    if (language === "prompt") {
      return <PromptBlock code={children} className="not-typeset my-4" />;
    }

    if (shellLanguages.has(language)) {
      return <PackageCommand code={children} className="not-typeset my-4" />;
    }

    return (
      <UICodeBlock
        wrap
        code={children}
        language={language}
        className="not-typeset my-4"
      />
    );
  }

  return (
    <code {...props} className={className}>
      {children}
    </code>
  );
};

const MarkdownPre = ({ children }: ComponentProps<"pre">): ReactNode =>
  children;

const MarkdownSteps = ({ children }: { children?: ReactNode }) => (
  <Steps className="mt-8">{children}</Steps>
);

/** The step's heading is its title, so it sits level with the marker at its own size. */
const MarkdownStep = ({ children }: { children?: ReactNode }) => (
  <StepsItem className="pb-10">
    <StepsMarker />
    <StepsContent className="*:first:mt-[calc((var(--steps-marker)-1lh)/2)]">
      {children}
    </StepsContent>
  </StepsItem>
);

const components = {
  [stepTag]: MarkdownStep,
  [stepsTag]: MarkdownSteps,
  a: MarkdownLink,
  caption: TableCaption,
  code: MarkdownCode,
  pre: MarkdownPre,
  table: MarkdownTable,
  tbody: TableBody,
  td: TableCell,
  tfoot: TableFooter,
  th: TableHead,
  thead: TableHeader,
  tr: TableRow,
} satisfies MarkdownComponents;

export const Prose = ({ tree }: { tree: MarkdownDocument }) => (
  <div className="typeset docs-links markdown-copy">
    <Markdown components={components}>{tree}</Markdown>
  </div>
);

export const CopyPageButton = ({ path }: { path: string }) => {
  const markdown = useCallback(async () => {
    const response = await fetch(path === "/" ? "/index.md" : `${path}.md`);

    if (!response.ok) {
      throw new Error("Markdown unavailable");
    }

    return await response.text();
  }, [path]);

  return (
    <CopyButton
      value={markdown}
      variant="outline"
      size="xs"
      aria-label="Copy page as Markdown"
    >
      <CopyButtonIcon />
      <CopyButtonLabel>
        <CopyButtonLabelIdle>Copy Markdown</CopyButtonLabelIdle>
        <CopyButtonLabelCopied>Copied</CopyButtonLabelCopied>
        <CopyButtonLabelError>Failed</CopyButtonLabelError>
      </CopyButtonLabel>
    </CopyButton>
  );
};
