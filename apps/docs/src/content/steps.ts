import type { ComponentNode, MarkdownExtension } from "@tanstack/markdown";
import { commentComponentsExtension } from "@tanstack/markdown/extensions/comment-components";

/** The elements `Prose` draws with the Steps component. */
export const stepsTag = "docs-steps";
export const stepTag = "docs-step";

/** Splits a block's content into steps: each of its highest headings starts one. */
const groupSteps = (node: ComponentNode): ComponentNode => {
  if (node.name !== "steps") {
    throw new Error(`Unknown Markdown block "${node.name}".`);
  }

  const depths = node.children.flatMap((child) =>
    child.type === "heading" ? [child.depth] : []
  );

  const depth = Math.min(...depths);
  const [first] = node.children;

  // A missing end marker leaves the block empty, so this reports that too.
  if (first?.type !== "heading" || first.depth !== depth) {
    throw new Error(
      "A steps block needs an end marker, and has to start with its first step's heading."
    );
  }

  const steps: ComponentNode[] = [];

  for (const child of node.children) {
    if (child.type === "heading" && child.depth === depth) {
      steps.push({
        attributes: {},
        children: [],
        name: "step",
        tagName: stepTag,
        type: "component",
      });
    }

    steps.at(-1)?.children.push(child);
  }

  return { ...node, children: steps, tagName: stepsTag };
};

/**
 * Numbered steps in Markdown. The headings stay ordinary headings, so they keep their anchors and
 * their place in the table of contents, and the source reads the same without the markers.
 *
 *     <!-- ::start:steps -->
 *     ### Install the packages
 *     ### Copy the files
 *     <!-- ::end:steps -->
 */
export const stepsExtension = (): MarkdownExtension =>
  commentComponentsExtension({ transformComponent: groupSteps });

/** Removes the markers, for the Markdown served to agents. */
export const withoutStepMarkers = (markdown: string) =>
  markdown.replaceAll(/^<!-- ::(?:start|end):steps -->\n+/gmu, "");
