import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";

export default function ButtonRoundedExample() {
  return (
    <div className="flex flex-col gap-section">
      <Button variant="outline" size="icon" className="rounded-full">
        <Icon name="arrow-up-01" />
      </Button>
    </div>
  );
}
