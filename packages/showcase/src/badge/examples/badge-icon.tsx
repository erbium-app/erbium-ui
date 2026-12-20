import { Badge } from "@erbium/ui/components/badge";
import { Icon } from "@erbium/ui/components/icon";

export default function BadgeWithIconLeftExample() {
  return (
    <div className="flex flex-wrap gap-related">
      <Badge variant="success" statusIcon>
        Verified
      </Badge>
      <Badge variant="outline">
        Private
        <Icon name="lock" data-icon="inline-end" />
      </Badge>
    </div>
  );
}
