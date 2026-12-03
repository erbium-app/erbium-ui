import {
  Editable,
  EditableInput,
  EditablePreview,
} from "@erbium/ui/components/editable";
import { Kbd } from "@erbium/ui/components/kbd";
import { useState } from "react";

export default function EditableExample() {
  const [name, setName] = useState("Overview");

  return (
    <div className="flex w-96 items-center gap-related rounded-lg border border-transparent p-2 text-caption">
      <span className="shrink-0 text-muted-foreground">Tab</span>
      <Editable
        value={name}
        onValueChange={setName}
        className="min-w-0 flex-1 font-medium"
      >
        <EditablePreview aria-label="Rename tab" />
        <EditableInput aria-label="Tab name" maxLength={48} />
      </Editable>
      <span className="inline-flex shrink-0 items-center gap-tight">
        <Kbd hotkey="Enter" />
        <Kbd hotkey="Escape" />
      </span>
    </div>
  );
}
