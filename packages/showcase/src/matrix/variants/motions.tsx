import { Matrix } from "@erbium/ui/blocks/matrix";
import type { MatrixMotionName } from "@erbium/ui/blocks/matrix";

const groups: [string, MatrixMotionName[]][] = [
  [
    "Whole grid",
    ["wave", "breathe", "squeeze", "split", "metronome", "drop", "stutter"],
  ],
  ["From the center", ["pulse", "bubble", "bloom", "knock"]],
  ["Around", ["spin", "radar", "orbit", "pinwheel", "crescent"]],
  ["Along a path", ["spiral", "snake", "infinity", "columns"]],
  [
    "Across",
    ["scan", "fill", "stack", "sweep", "veil", "rise", "fall", "surge"],
  ],
];

export default function MatrixMotionsExample() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-section text-caption">
      {groups.map(([group, motions]) => (
        <section key={group} className="flex flex-col gap-group">
          <h3 className="text-muted-foreground">{group}</h3>
          <ul className="grid grid-cols-3 gap-group sm:grid-cols-5">
            {motions.map((motion) => (
              <li
                key={motion}
                className="flex flex-col items-center gap-related"
              >
                <Matrix motion={motion} className="size-8" />
                {motion}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
