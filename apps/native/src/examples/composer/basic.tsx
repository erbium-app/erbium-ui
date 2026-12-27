import { Composer } from "@erbium/ui-native/components/composer";
import { Text } from "@erbium/ui-native/components/text";
import { useState } from "react";

const Example = () => {
  const [value, setValue] = useState("");
  const [sent, setSent] = useState("");

  return (
    <>
      <Text>{sent}</Text>
      <Composer.Root
        view={{ state: "finished", questions: [] }}
        capabilities={{
          steer: false,
          interrupt: false,
          questions: false,
          approvals: false,
          images: false,
          tools: false,
          streaming: true,
          resume: false,
          nativeFork: false,
          history: [],
          models: [],
        }}
        value={value}
        onValueChange={setValue}
        onAction={(action) => {
          if (action._tag === "Message") {
            setSent(action.prompt.text);
            setValue("");
          }
        }}
      />
    </>
  );
};

export default Example;
