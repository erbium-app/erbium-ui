import { iconNames } from "@erbium-ui/icons";
import { Icon } from "@erbium/ui/components/icon";

export default function IconsGalleryExample() {
  return (
    <ul className="grid w-full grid-cols-[repeat(auto-fill,minmax(--spacing(28),1fr))] gap-section">
      {iconNames.map((name) => (
        <li
          key={name}
          className="flex flex-col items-center gap-related text-center"
        >
          <Icon name={name} className="size-6" />
          <span className="text-metadata wrap-anywhere text-muted-foreground">
            {name}
          </span>
        </li>
      ))}
    </ul>
  );
}
