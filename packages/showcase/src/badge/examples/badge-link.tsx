import { Badge } from "@erbium/ui/components/badge";
import { Icon } from "@erbium/ui/components/icon";

export default function BadgeAsLinkExample() {
  return (
    <Badge render={<a aria-label="View changelog" href="#link" />}>
      View changelog <Icon name="arrow-up-right-01" data-icon="inline-end" />
    </Badge>
  );
}
