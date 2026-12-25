import { isRemoteUrl } from "@erbium-ui/react-native/streaming-response";
import type {
  BlockNode,
  InlineNode,
  ListNode,
  TableNode,
  UrlTransform,
} from "@tanstack/markdown";
import { calloutsExtension } from "@tanstack/markdown/extensions/callouts";
import { streamingMarkdownExtension } from "@tanstack/markdown/extensions/streaming";
import { parseMarkdown } from "@tanstack/markdown/parser";
import * as React from "react";
import { Image, Text as NativeText, View } from "react-native";
import remend from "remend";

import { cn } from "#lib/utils";

import { Alert, AlertTitle } from "./alert";
import { Box } from "./box";
import { Checkbox } from "./checkbox";
import { CodeBlock } from "./code-block";
import type { CodeBlockProps } from "./code-block";
import { useOpenLink } from "./link";
import { Separator } from "./separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
import { Text } from "./text";

/* Markdown drawn with the other components. `StreamingResponse` is how an app uses it. */

interface MarkdownHandlers {
  onCopyCode: CodeBlockProps["onCopy"];
  onLinkPress: ((href: string) => void) | undefined;
}

const HandlersContext = React.createContext<MarkdownHandlers>({
  onCopyCode: undefined,
  onLinkPress: undefined,
});

const LinkText = ({
  children,
  href,
}: React.PropsWithChildren<{ href: string }>) => {
  const { onLinkPress } = React.useContext(HandlersContext);

  const open = useOpenLink({
    href,
    onPress:
      onLinkPress === undefined
        ? undefined
        : () => {
            onLinkPress(href);
          },
  });

  return (
    <NativeText
      className="text-link underline"
      onPress={open}
      role="link"
      suppressHighlighting
    >
      {children}
    </NativeText>
  );
};

const inlineClassNames = {
  emphasis: "italic",
  strike: "text-muted-foreground line-through",
  strong: "font-sans-semibold",
};

/* Nested text takes its style from the text around it, so these use the plain element. */
const drawInline = (nodes: readonly InlineNode[]): React.ReactNode =>
  // oxlint-disable-next-line react/no-array-index-key, react-doctor/no-array-index-as-key -- text only grows at its end, so a node keeps its place.
  nodes.map((node, index) => <Inline key={index} node={node} />);

const Inline = ({ node }: { node: InlineNode }): React.ReactNode => {
  switch (node.type) {
    case "text":
    case "inlineHtml": {
      return node.value;
    }

    case "break": {
      return "\n";
    }

    case "inlineCode": {
      return (
        <NativeText className="bg-muted font-mono">{node.value}</NativeText>
      );
    }

    case "emphasis":
    case "strike":
    case "strong": {
      return (
        <NativeText className={inlineClassNames[node.type]}>
          {drawInline(node.children)}
        </NativeText>
      );
    }

    case "link": {
      return node.href === "" ? (
        drawInline(node.children)
      ) : (
        <LinkText href={node.href}>{drawInline(node.children)}</LinkText>
      );
    }

    case "footnoteReference": {
      return ` [${String(node.number)}]`;
    }

    // A picture between words: a view cannot stand in a line of text, so its description does.
    case "image": {
      return node.alt;
    }

    case "inlineComponent": {
      return drawInline(node.children);
    }

    default: {
      return null;
    }
  }
};

interface PartProps<TNode> {
  node: TNode;
}

const headingClassNames = {
  1: "mt-3 text-display",
  2: "mt-3 text-title",
  3: "mt-2 text-subtitle",
  4: "mt-1 font-sans-semibold",
  5: "mt-1 font-sans-semibold",
  6: "mt-1 font-sans-semibold",
};

const List = ({ node: { items, ordered, start = 1 } }: PartProps<ListNode>) => (
  <View className="gap-2" role="list">
    {items.map((item, index) => (
      // oxlint-disable-next-line react/no-array-index-key, react-doctor/no-array-index-as-key -- a list only grows at its end.
      <View className="flex-row gap-related" key={index} role="listitem">
        {item.checked === undefined ? (
          <Text className="min-w-5 text-end text-muted-foreground tabular-nums">
            {ordered ? `${String(start + index)}.` : "•"}
          </Text>
        ) : (
          <View className="min-w-5 items-end pt-1">
            <Checkbox aria-label="Done" checked={item.checked} readOnly />
          </View>
        )}
        <View className="flex-1 gap-2">{drawBlocks(item.children)}</View>
      </View>
    ))}
  </View>
);

const textOf = (nodes: readonly InlineNode[]): string =>
  nodes
    .map((node) => {
      if ("children" in node) {
        return textOf(node.children);
      }

      return "value" in node ? node.value : "";
    })
    .join("");

const letterWidth = 8;

/** React Native lines no columns up, so each is as wide as its longest text, within reason. */
const columnWidths = ({ header, rows }: TableNode) =>
  header.map((_, column) => {
    const longest = Math.max(
      ...[header, ...rows].map(
        (cells) => textOf(cells[column]?.children ?? []).length
      )
    );

    return { width: Math.min(240, Math.max(72, longest * letterWidth + 24)) };
  });

const alignClassNames = { center: "text-center", right: "text-end" };

const alignClassName = (align: TableNode["align"][number]) =>
  align === "center" || align === "right" ? alignClassNames[align] : undefined;

const DataTable = ({ node }: PartProps<TableNode>) => {
  const widths = columnWidths(node);

  const cellText = (column: number, cells: TableNode["header"]) => (
    <Text className={cn("flex-1", alignClassName(node.align[column]))}>
      {drawInline(cells[column]?.children ?? [])}
    </Text>
  );

  /* oxlint-disable react/no-array-index-key, react-doctor/no-array-index-as-key -- a table only grows at its end. */
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {widths.map((style, column) => (
            <TableHead key={column} style={style}>
              {cellText(column, node.header)}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {node.rows.map((cells, row) => (
          <TableRow key={row}>
            {widths.map((style, column) => (
              <TableCell key={column} style={style}>
                {cellText(column, cells)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
  /* oxlint-enable react/no-array-index-key, react-doctor/no-array-index-as-key */
};

const calloutVariants = new Map<
  string,
  "default" | "error" | "info" | "success" | "warning"
>([
  ["caution", "error"],
  ["important", "info"],
  ["note", "default"],
  ["tip", "success"],
  ["warning", "warning"],
]);

const CodePart = ({ code, title }: { code: string; title?: string }) => {
  const { onCopyCode: handleCopy } = React.useContext(HandlersContext);

  return <CodeBlock code={code} onCopy={handleCopy} title={title} />;
};

const drawBlock = (node: BlockNode): React.ReactNode => {
  switch (node.type) {
    case "heading": {
      return (
        <Text className={headingClassNames[node.depth]} role="heading">
          {drawInline(node.children)}
        </Text>
      );
    }

    case "paragraph": {
      const [first] = node.children;

      return node.children.length === 1 && first?.type === "image" ? (
        <Image
          accessible
          aria-label={first.alt}
          className="h-48 w-full rounded-lg"
          resizeMode="contain"
          source={{ uri: first.src }}
        />
      ) : (
        <Text selectable>{drawInline(node.children)}</Text>
      );
    }

    case "code": {
      const title = node.title ?? node.lang;

      return (
        <CodePart
          code={node.value}
          {...(title === undefined ? null : { title })}
        />
      );
    }

    case "list": {
      return <List node={node} />;
    }

    case "blockquote": {
      return (
        <Box className="gap-2 border-s-2 border-border ps-3 text-muted-foreground">
          {drawBlocks(node.children)}
        </Box>
      );
    }

    case "table": {
      return <DataTable node={node} />;
    }

    case "callout": {
      return (
        <Alert variant={calloutVariants.get(node.kind.toLowerCase())}>
          <AlertTitle>{node.title}</AlertTitle>
          {drawBlocks(node.children)}
        </Alert>
      );
    }

    case "thematicBreak": {
      return <Separator className="my-2" />;
    }

    case "footnotes": {
      return (
        <Box className="gap-2 text-caption text-muted-foreground">
          {node.items.map((item) => (
            <View className="flex-row gap-related" key={item.id}>
              <Text>{`[${String(item.number)}]`}</Text>
              <View className="flex-1">{drawBlocks(item.children)}</View>
            </View>
          ))}
        </Box>
      );
    }

    case "html": {
      return <Text>{node.value}</Text>;
    }

    case "component": {
      return <View className="gap-4">{drawBlocks(node.children)}</View>;
    }

    default: {
      return null;
    }
  }
};

/** Draws a block again only when it changed, which while text arrives is the last one. */
const Block = React.memo(
  ({ node }: PartProps<BlockNode>): React.ReactNode => drawBlock(node),
  (previous, next) =>
    JSON.stringify(previous.node) === JSON.stringify(next.node)
);

Block.displayName = "MarkdownBlock";

const drawBlocks = (nodes: readonly BlockNode[]): React.ReactNode =>
  // oxlint-disable-next-line react/no-array-index-key, react-doctor/no-array-index-as-key -- a document only grows at its end.
  nodes.map((node, index) => <Block key={index} node={node} />);

/* A remote image loads as soon as it is drawn, so a model that was tricked could send data away in
   its URL. Links stay, since they load only when someone follows them. */
const blockRemoteImages: UrlTransform = (_url, kind, url) =>
  kind === "image" && isRemoteUrl(url) ? null : url;

const extensions = [calloutsExtension(), streamingMarkdownExtension()];

interface MarkdownProps {
  children: string;
  onCopyCode?: CodeBlockProps["onCopy"];
  /** What a press on a link does. By default it opens in the browser. */
  onLinkPress?: ((href: string) => void) | undefined;
  /** Closes syntax that is still open at the end. @default false */
  streaming?: boolean | undefined;
  /** Changes a link or image URL, or removes it with `null`. By default remote images go. */
  urlTransform?: UrlTransform | undefined;
}

const Markdown = ({
  children,
  onCopyCode,
  onLinkPress,
  streaming = false,
  urlTransform = blockRemoteImages,
}: MarkdownProps) => {
  const { children: blocks } = React.useMemo(
    () =>
      parseMarkdown(
        streaming ? remend(children, { linkMode: "text-only" }) : children,
        { extensions, urlTransform }
      ),
    [children, streaming, urlTransform]
  );

  const handlers = React.useMemo(
    () => ({ onCopyCode, onLinkPress }),
    [onCopyCode, onLinkPress]
  );

  return (
    <HandlersContext.Provider value={handlers}>
      {drawBlocks(blocks)}
    </HandlersContext.Provider>
  );
};

export { Markdown };

export type { MarkdownProps };
