import { useMediaQuery } from "@erbium/ui/hooks/use-media-query";

export default function UseMediaQueryExample() {
  const canHover = useMediaQuery("(hover: hover)", {});

  return (
    <p aria-live="polite">
      Your primary pointer{" "}
      {canHover ? "supports hover" : "doesn’t support hover"}.
    </p>
  );
}
