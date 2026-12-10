/**
 * A panel that opens and closes by animating its height. It clips only the block axis, the one
 * that moves, so the rims, shadows and focus rings that surfaces draw outside their box show at
 * its sides. Set its height to the variable Base UI measures for it.
 *
 * `flow-root` keeps the content's margins inside, and `min-w-0` lets it shrink in a flex or grid
 * parent, as hiding both axes would. The content is measured as the panel starts to open, when
 * hiding the overflow reports its full height in every browser and the panel is still empty.
 */
const disclosurePanel =
  "flow-root min-w-0 overflow-y-clip transition-[height] duration-200 data-ending-style:h-0 data-starting-style:h-0 data-starting-style:overflow-hidden motion-reduce:transition-none";

export { disclosurePanel };
