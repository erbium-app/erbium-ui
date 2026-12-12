import { serializeMarkdown } from "@erbium-ui/react/editor/markdown";

import { readPageRevision } from "./revision.server";

type Page = ReturnType<typeof readPageRevision>;

type Block = Page["doc"];

interface Budget {
  maxTokens: number;
  countTokens: (markdown: string) => number;
}

interface PageChunk {
  pageId: string;
  revision: number;
  ordinal: number;
  headings: string[];
  from: number;
  to: number;
  text: string;
  markdown: string;
}

const markdownOf = (block: Block) =>
  // oxlint-disable-next-line typescript/no-unsafe-assignment -- validated ProseMirror nodes serialize to Tiptap JSON.
  serializeMarkdown({ type: "doc", content: [block.toJSON()] });

// Split between sibling items first. Keep wrappers and numbering in each Markdown excerpt.
const splitBlock = (
  block: Block,
  base: number,
  budget: Budget,
  from = base,
  to = base + block.nodeSize
): Pick<PageChunk, "from" | "to" | "text" | "markdown">[] => {
  const markdown = markdownOf(block);
  const text = block.textBetween(0, block.content.size, "\n", "\n");

  if (budget.countTokens(markdown) <= budget.maxTokens) {
    return [{ from, to, text, markdown }];
  }

  if (!block.isTextblock && block.childCount > 1) {
    const middle = Math.floor(block.childCount / 2);
    const offset = block.resolve(0).posAtIndex(middle);
    const prefix = block.cut(0, offset);
    const tail = block.cut(offset);

    const suffix =
      block.type.name === "orderedList"
        ? block.type.create(
            { ...block.attrs, start: Number(block.attrs.start) + middle },
            tail.content
          )
        : tail;

    return [
      ...splitBlock(prefix, base, budget, from, base + offset + 1),
      ...splitBlock(suffix, base + offset, budget, base + offset + 1, to),
    ];
  }

  if (!block.isTextblock || block.content.size < 2) {
    throw new RangeError("A single block exceeds the embedding budget");
  }

  let offset = Math.floor(block.content.size / 2);

  if (/[\uD800-\uDBFF]$/u.test(block.textBetween(0, offset, "", "\n"))) {
    offset += 1;
  }

  if (offset >= block.content.size) {
    throw new RangeError("A single character exceeds the embedding budget");
  }

  return [
    ...splitBlock(block.cut(0, offset), base, budget, from, base + offset + 1),
    ...splitBlock(
      block.cut(offset),
      base + offset,
      budget,
      base + offset + 1,
      to
    ),
  ];
};

const pageChunks = (json: string, budget: Budget) => {
  const { pageId, revision, doc } = readPageRevision(json);

  if (!Number.isSafeInteger(budget.maxTokens) || budget.maxTokens < 1) {
    throw new RangeError("Expected a positive embedding budget");
  }

  const chunks: PageChunk[] = [];
  let path: { level: number; title: string }[] = [];
  let current: PageChunk | null = null;
  let position = 0;

  for (const block of doc.content.content) {
    const from = position;
    position += block.nodeSize;

    if (block.type.name === "heading") {
      const level = Number(block.attrs.level);
      path = path.filter((entry) => entry.level < level);

      if (block.textContent.trim()) {
        path.push({ level, title: block.textContent });
      }

      current = null;
    }

    if (!block.textContent.trim()) {
      continue;
    }

    for (const part of splitBlock(block, from, budget)) {
      const joined = current ? `${current.markdown}\n\n${part.markdown}` : "";

      if (current && budget.countTokens(joined) <= budget.maxTokens) {
        current.markdown = joined;
        current.text += `\n${part.text}`;
        current.to = part.to;
      } else {
        current = {
          pageId,
          revision,
          ordinal: chunks.length,
          headings: path.map((entry) => entry.title),
          ...part,
        };
        chunks.push(current);
      }
    }
  }

  return chunks;
};

export { pageChunks };

export type { PageChunk };
