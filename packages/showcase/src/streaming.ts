import { useCallback } from "react";

import {
  currentRow,
  replyScript,
  rowText,
  stopView,
  useSnapshotPlayer,
} from "./scripted-session";
import type { TextScriptOptions } from "./scripted-session";

const useSimulatedReply = () => {
  const { play, stop, view } = useSnapshotPlayer();
  const row = currentRow(view);

  const start = useCallback(
    (text: string, options?: TextScriptOptions) => {
      play(replyScript(text, options));
    },
    [play]
  );

  return {
    view,
    row,
    start,
    text: rowText(row),
    reasoning: rowText(currentRow(view, "ReasoningSummary")),
    stop: () => {
      if (view.state === "working") {
        stop(stopView(view));
      }
    },
  };
};

export { useSimulatedReply };
