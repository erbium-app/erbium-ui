import { Button } from "@erbium/ui/components/button";

export default function SpinnerButtonExample() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-group">
      <Button state="loading" variant="default">
        default
      </Button>
      <Button state="loading" variant="secondary">
        secondary
      </Button>
      <Button state="loading" variant="outline">
        outline
      </Button>
      <Button state="loading" variant="ghost">
        ghost
      </Button>
      <Button state="loading" variant="link">
        link
      </Button>
      <Button state="loading" variant="embedded">
        embedded
      </Button>
      <Button state="loading" variant="error">
        error
      </Button>
      <Button state="loading" variant="info">
        info
      </Button>
      <Button state="loading" variant="success">
        success
      </Button>
      <Button state="loading" variant="warning">
        warning
      </Button>
      <Button state="loading" variant="ghost-error">
        ghost-error
      </Button>
      <Button state="loading" variant="ghost-info">
        ghost-info
      </Button>
      <Button state="loading" variant="ghost-success">
        ghost-success
      </Button>
      <Button state="loading" variant="ghost-warning">
        ghost-warning
      </Button>
    </div>
  );
}
