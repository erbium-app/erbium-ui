import type { Extensions } from "@tiptap/core";
import type { ComponentType } from "react";

import { Callout } from "./callout";
import { createCallout } from "./callout-view";
import type { EditorCalloutProps } from "./callout-view";
import { tableBlocks } from "./table";
import { createToggleBlocks } from "./toggle";

interface PageBlocksOptions {
  /** Frame around a callout's blocks, such as its icon and a choice of tone. */
  callout?: ComponentType<EditorCalloutProps>;
  /** The name of the button that opens a toggle. */
  toggleLabel?: string;
}

/** The blocks of a knowledge page that a plain document has no need for. */
const createPageBlocks = ({
  callout,
  toggleLabel = "Show content",
}: PageBlocksOptions = {}): Extensions => [
  ...createToggleBlocks(toggleLabel),
  callout ? createCallout(callout) : Callout,
  ...tableBlocks,
];

/** The same blocks without a frame, to read, check or export a page where no editor is drawn. */
const pageBlocks = createPageBlocks();

export { createPageBlocks, pageBlocks };

export { calloutTones } from "./callout";

export type { CalloutTone } from "./callout";

export type { EditorCalloutProps } from "./callout-view";

export { editorTableCommands } from "./table";

export type { PageBlocksOptions };
