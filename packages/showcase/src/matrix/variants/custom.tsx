import { Matrix, matrixMotions } from "@erbium/ui/blocks/matrix";
import type { MatrixMotion } from "@erbium/ui/blocks/matrix";

// The tip beats first, and the beat travels up the heart.
const heartbeat: MatrixMotion = {
  dots: [".x.x.", "xxxxx", "xxxxx", ".xxx.", "..x.."],
  duration: 1200,
  effect: "knock",
  order: [
    [4, 4, 4, 4, 4],
    [3, 3, 3, 3, 3],
    [2, 2, 2, 2, 2],
    [1, 1, 1, 1, 1],
    [0, 0, 0, 0, 0],
  ],
  turns: 16,
};

const slowRadar: MatrixMotion = { ...matrixMotions.radar, duration: 3600 };

export default function MatrixCustomExample() {
  return (
    <div className="flex items-center gap-section">
      <Matrix motion={heartbeat} className="size-8 text-error" />
      <Matrix motion={slowRadar} className="size-8" />
    </div>
  );
}
