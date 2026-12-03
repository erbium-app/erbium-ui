import { CodeBlock } from "@erbium/ui/blocks/code-block";
import { Field, FieldLabel } from "@erbium/ui/components/field";
import { Textarea } from "@erbium/ui/components/textarea";
import { useState } from "react";

export default function CodeBlockChangingSourceExample() {
  const [code, setCode] = useState('const greeting = "Hello, Erbium.";\n');

  return (
    <div className="grid w-full max-w-xl gap-group">
      <Field>
        <FieldLabel>Source</FieldLabel>
        <Textarea
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
          }}
          className="font-mono"
        />
      </Field>
      <CodeBlock code={code} language="ts" title="Live source" />
      <p className="text-metadata text-muted-foreground">
        Copy, then edit the source. Feedback resets and the next copy uses the
        new text.
      </p>
    </div>
  );
}
