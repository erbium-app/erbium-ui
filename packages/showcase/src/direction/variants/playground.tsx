import { Button } from "@erbium/ui/components/button";
import { DirectionProvider } from "@erbium/ui/components/direction";

export const defaultProps = { direction: "ltr" } satisfies {
  direction: "ltr" | "rtl";
};

export default function DirectionPlaygroundExample(
  args: { direction: "ltr" | "rtl" } = defaultProps
) {
  return (
    <DirectionProvider direction={args.direction}>
      <div dir={args.direction}>
        Direction: {args.direction}
        <div className="mt-2 flex gap-related">
          <Button variant="outline">First</Button>
          <Button variant="outline">Second</Button>
        </div>
      </div>
    </DirectionProvider>
  );
}
