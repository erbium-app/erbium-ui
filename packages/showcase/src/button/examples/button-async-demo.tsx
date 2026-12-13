import { Button } from "@erbium/ui/components/button";
import { useAsyncDebouncer } from "@tanstack/react-pacer/async-debouncer";
import type { ComponentProps } from "react";

export const AsyncButton = ({
  children,
  successLabel,
  variant,
}: {
  children: string;
  successLabel: string;
  variant?: ComponentProps<typeof Button>["variant"];
}) => {
  const request = useAsyncDebouncer(
    async () => {
      // An app sends its request here; the debouncer's wait stands in for the request's latency.
    },
    { wait: 1200 }
  );

  return (
    <Button
      variant={variant}
      onClick={async () => {
        await request.maybeExecute();
      }}
      successLabel={successLabel}
    >
      {children}
    </Button>
  );
};

const ButtonAsyncDemo = () => (
  <div className="flex flex-wrap items-center gap-related">
    <AsyncButton successLabel="Saved">Save</AsyncButton>
    <AsyncButton successLabel="Updated" variant="outline">
      Update
    </AsyncButton>
  </div>
);

export default ButtonAsyncDemo;
