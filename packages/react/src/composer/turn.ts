/** A prompt on its way to the host. */
interface Turn {
  controller: AbortController;
  /** Ends the wait for the host. */
  begin: () => void;
}

/**
 * Follows the one prompt that is on its way to the host. It has arrived once the host says so or
 * the reply begins, whichever comes first, and until then it can be called back.
 */
const createComposerTurn = () => {
  let current: Turn | null = null;

  return {
    /** The reply runs, which shows that its prompt arrived. */
    begin: () => {
      current?.begin();
    },
    /** Calls the prompt back. The host still has the last word on whether it was taken. */
    cancel: () => {
      current?.controller.abort();
    },
    /**
     * Gives a prompt to the host. Resolves `true` once it arrived and `false` when it was called
     * back first; any other rejection passes.
     */
    async deliver(send: (signal: AbortSignal) => Promise<void>) {
      const controller = new AbortController();
      let begin!: () => void;

      // oxlint-disable-next-line promise/avoid-new -- the reply settles it, on ES2023, which lacks Promise.withResolvers.
      const begun = new Promise<void>((resolve) => {
        begin = resolve;
      });

      const turn: Turn = { begin, controller };
      current = turn;

      try {
        await Promise.race([send(controller.signal), begun]);

        return true;
      } catch (error) {
        if (controller.signal.aborted) {
          return false;
        }

        throw error;
      } finally {
        if (current === turn) {
          current = null;
        }
      }
    },
  };
};

export { createComposerTurn };
