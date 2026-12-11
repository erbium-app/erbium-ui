import { Button } from "@erbium/ui/components/button";
import { useAutoplayProgress } from "@erbium/ui/hooks/use-autoplay-progress";
import { domAnimation, LazyMotion, m } from "motion/react";
import { useState } from "react";

const tips = [
  "Press and drag across checkboxes to select several at once.",
  "Links load their page when you move toward them.",
  "Drag the edge of the sidebar to resize it.",
];

export default function UseAutoplayProgressExample() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const progress = useAutoplayProgress({
    playing,
    count: tips.length,
    duration: 4000,
    held: hovered || focused,
    onAdvance: setIndex,
    value: index,
  });

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the handlers only hold the clock while the tip is being read; nothing here is activated.
    <section
      aria-label="Tips"
      className="grid w-80 max-w-full gap-group"
      onBlur={() => {
        setFocused(false);
      }}
      onFocus={(event) => {
        // A click on a button leaves focus behind; only keyboard focus holds the tip.
        setFocused(event.target.matches(":focus-visible"));
      }}
      onPointerEnter={() => {
        setHovered(true);
      }}
      onPointerLeave={() => {
        setHovered(false);
      }}
    >
      <p className="min-h-12">{tips[index]}</p>
      <div className="h-1 overflow-hidden rounded-full bg-muted">
        <LazyMotion features={domAnimation}>
          <m.div
            className="h-full origin-left bg-primary rtl:origin-right"
            style={{ scaleX: progress }}
          />
        </LazyMotion>
      </div>
      <div className="flex gap-related">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setPlaying(!playing);
          }}
        >
          {playing ? "Pause" : "Play"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setIndex((index + 1) % tips.length);
          }}
        >
          Next tip
        </Button>
      </div>
    </section>
  );
}
