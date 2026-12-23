import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";

export default function IconsAppearanceExample() {
  return (
    <div className="flex flex-wrap items-center gap-section">
      <Button variant="outline">
        <Icon name="download-01" />
        Download
      </Button>
      <Icon name="heart" className="size-6 text-error" />
      <Icon name="heart" className="size-6 [--icon-stroke-width:2.5]" />
      <Icon name="lang-typescript-duo" className="size-6" />
    </div>
  );
}
