import type {
  ComposerMessage,
  ComposerSendDetails,
  ComposerChat,
} from "@erbium-ui/react/composer";
import type { ComposerAction, State } from "@erbium-ui/react/session";
import { useEffect, useRef, useState } from "react";

const useSimulatedChat = () => {
  const [state, setState] = useState<State>("finished");
  const [prompts, setPrompts] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    []
  );

  const stop = () => {
    clearTimeout(timer.current);
    setState("finished");
  };

  const append = ({ markdown }: ComposerMessage<unknown>) => {
    setPrompts((current) => [...current, markdown]);
  };

  return {
    prompts,
    onAction: (action: ComposerAction) => {
      if (action._tag === "Message") {
        setPrompts((current) => [...current, action.prompt.text]);
        setState("working");
        timer.current = setTimeout(stop, 6000);

        return;
      }

      const { control } = action;

      if (control._tag === "Interrupt") {
        stop();
      }

      if (control._tag === "Steer") {
        setPrompts((current) => [...current, control.prompt.text]);
      }
    },
    chat: { state, stop } satisfies ComposerChat,
    send: (
      message: ComposerMessage<unknown>,
      { signal }: ComposerSendDetails
    ) => {
      signal.throwIfAborted();
      append(message);
      setState("working");
      timer.current = setTimeout(stop, 6000);
    },
    steer: async (message: ComposerMessage<unknown>) => {
      await Promise.resolve();
      append(message);

      return true;
    },
  };
};

export { useSimulatedChat };
