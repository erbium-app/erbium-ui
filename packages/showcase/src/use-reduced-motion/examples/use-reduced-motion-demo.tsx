import { useReducedMotion } from "@erbium/ui/hooks/use-reduced-motion";

export default function UseReducedMotionExample() {
  const reducedMotion = useReducedMotion();

  return (
    <p aria-live="polite">Reduced motion is {reducedMotion ? "on" : "off"}.</p>
  );
}
