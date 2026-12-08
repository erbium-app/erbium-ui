import {
  useDomSelectionSource,
  useSelectionPopover,
} from "@erbium-ui/react/selection-popover";
import { Icon } from "@erbium/ui/components/icon";
import { Input } from "@erbium/ui/components/input";
import {
  SelectionPopover,
  SelectionPopoverPanel,
  SelectionPopoverToolbar,
} from "@erbium/ui/components/selection-popover";
import { ToolbarButton } from "@erbium/ui/components/toolbar";
import { useRef } from "react";

const AskButton = () => {
  const { setView } = useSelectionPopover();

  return (
    <ToolbarButton
      onClick={() => {
        setView("ask");
      }}
    >
      <Icon name="sparkles" />
      Ask
    </ToolbarButton>
  );
};

export default function SelectionPopoverExample() {
  const container = useRef<HTMLDivElement>(null);
  const source = useDomSelectionSource(container);

  return (
    <div className="w-full max-w-md" ref={container}>
      <p className="text-body" data-selection-block="">
        Selection popovers keep actions out of the way until text is selected.
        Select a few words, then ask about them.
      </p>
      <SelectionPopover source={source}>
        <SelectionPopoverToolbar aria-label="Selection">
          <AskButton />
        </SelectionPopoverToolbar>
        <SelectionPopoverPanel aria-label="Ask about the selection" value="ask">
          <Input aria-label="Question" placeholder="Ask about this" />
        </SelectionPopoverPanel>
      </SelectionPopover>
    </div>
  );
}
