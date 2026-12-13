import { Button } from "@erbium/ui/components/button";

export default function ButtonLoadingExample() {
  return (
    <div className="flex gap-related">
      <Button state="loading">Saving</Button>
      <Button state="loading" variant="outline" loadingLabel="Generating">
        Generate
      </Button>
    </div>
  );
}
