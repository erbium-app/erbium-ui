import { BorderBeam } from "@erbium/ui/blocks/border-beam";
import { InputGroup, InputGroupInput } from "@erbium/ui/components/input-group";
import { Toggle } from "@erbium/ui/components/toggle";
import { useState } from "react";

export default function BorderBeamInputExample() {
  const [thinking, setThinking] = useState(true);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-group">
      <InputGroup>
        <InputGroupInput aria-label="Message" placeholder="Ask anything" />
        <BorderBeam effect="orbit" playback={thinking ? "loop" : "stopped"} />
      </InputGroup>
      <Toggle
        variant="outline"
        pressed={thinking}
        onPressedChange={setThinking}
      >
        Thinking
      </Toggle>
    </div>
  );
}
