import { Button } from "@erbium/ui/components/button";
import { toast } from "@erbium/ui/components/toast";

interface PlaygroundProps {
  type: Exclude<
    NonNullable<Parameters<typeof toast.add>[0]["type"]>,
    "default" | "loading"
  >;
  description: string;
}

export const defaultProps = {
  description: "Saved successfully",
  type: "success",
} satisfies PlaygroundProps;

export default function ToastPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <Button
      variant={args.type}
      onClick={() => {
        void toast.add({
          description: args.description,
          id: `toast-playground-${args.type}`,
          type: args.type,
        });
      }}
    >
      Show toast
    </Button>
  );
}
