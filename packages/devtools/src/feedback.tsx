import { lazy, Suspense } from "react";

// Builds drop these imports, so production ships neither tool.
const Agentation = import.meta.env.DEV
  ? lazy(async () => {
      const module = await import("agentation");

      return { default: module.Agentation };
    })
  : null;

const TanStackDevtools = import.meta.env.DEV
  ? lazy(async () => {
      const module = await import("@tanstack/react-devtools");

      return { default: module.TanStackDevtools };
    })
  : null;

// `data-tsd-source` is added by `./vite`. The rest replace Agentation's defaults, so the ones
// this repository uses are listed again.
const identifyingAttributes = [
  "data-tsd-source",
  "data-slot",
  "data-testid",
  "data-component",
];

/**
 * The Agentation toolbar, whose notes sync to `agentation-mcp`, and TanStack's source inspector:
 * hold Option+Shift (Alt+Shift) and click an element to open it. Development only.
 */
export const Feedback = ({ appName }: { appName: string }) =>
  Agentation === null || TanStackDevtools === null ? null : (
    <Suspense fallback={null}>
      <Agentation
        appName={appName}
        endpoint="http://localhost:4747"
        identifyingAttributes={identifyingAttributes}
      />
      <TanStackDevtools
        config={{
          hideUntilHover: true,
          inspectHotkey: ["Shift", "Alt"],
          position: "bottom-left",
        }}
      />
    </Suspense>
  );
