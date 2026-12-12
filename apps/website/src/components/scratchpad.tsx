import { useEditorSelectionText } from "@erbium-ui/react/editor";
import { BlockEditor } from "@erbium/ui/blocks/block-editor";
import { Button } from "@erbium/ui/components/button";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@erbium/ui/components/collapsible";
import { ToolbarButton } from "@erbium/ui/components/toolbar";
import { createContext, use, useEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";

interface Quote {
  source: string;
  text: string;
}

type Receiver = (quote: Quote) => void;

const SelectionContext = createContext<RefObject<Receiver | null> | null>(null);

// The scratchpad belongs to the shell. Only the mounted chat owns a draft.
const useSelectionReceiver = (enabled: boolean, receive: Receiver) => {
  const targetRef = use(SelectionContext);
  useEffect(() => {
    if (enabled && targetRef) {
      targetRef.current = receive;
    }

    return () => {
      if (targetRef?.current === receive) {
        targetRef.current = null;
      }
    };
  }, [enabled, receive, targetRef]);
};

const AskSelection = () => {
  const text = useEditorSelectionText();
  const targetRef = use(SelectionContext);

  return (
    <ToolbarButton
      size="sm"
      disabled={!text.trim()}
      onClick={() => {
        targetRef?.current?.({ source: "Scratchpad", text });
      }}
    >
      Ask about selection
    </ToolbarButton>
  );
};

const Scratchpad = ({ children }: { children: ReactNode }) => {
  const targetRef = useRef<Receiver | null>(null);
  const [mounted, setMounted] = useState(false);

  return (
    <SelectionContext value={targetRef}>
      <Collapsible
        className="shrink-0 px-6"
        onOpenChange={(open) => {
          if (open) {
            setMounted(true);
          }
        }}
      >
        <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>
          Scratchpad
        </CollapsibleTrigger>
        <CollapsibleContent keepMounted>
          {mounted && (
            <div className="mx-auto max-h-[35dvh] max-w-3xl overflow-auto pb-2">
              <p className="text-caption text-muted-foreground">
                Shared across chats in this tab. Reloading clears these notes.
              </p>
              <BlockEditor
                label="Scratchpad notes"
                selectionActions={<AskSelection />}
              />
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
      {children}
    </SelectionContext>
  );
};

export { Scratchpad, useSelectionReceiver };

export type { Quote };
