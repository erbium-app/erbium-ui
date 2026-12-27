import { Button } from "@erbium/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@erbium/ui/components/empty";
import { Spinner } from "@erbium/ui/components/spinner";
import { useRouter } from "@tanstack/react-router";

export const PendingStatus = () => (
  <div className="flex min-h-full flex-1 items-center justify-center p-8">
    <Spinner aria-label="Loading" />
  </div>
);

// The message is not shown, but Start still sends it in the page's data: keep internals out of
// errors thrown from loaders and server functions.
export const ErrorStatus = () => {
  const router = useRouter();

  return (
    <Empty className="border-0">
      <EmptyHeader>
        <EmptyTitle>Something went wrong</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button
          variant="outline"
          onClick={async () => {
            await router.invalidate();
          }}
        >
          Try again
        </Button>
      </EmptyContent>
    </Empty>
  );
};
