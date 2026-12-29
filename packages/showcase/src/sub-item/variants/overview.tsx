import { Icon } from "@erbium/ui/components/icon";
import { SubItem, SubItems } from "@erbium/ui/components/sub-item";

const rowClassName = "flex row-size w-full items-center gap-tight text-control";

export default function SubItemOverviewExample() {
  return (
    <div className="flex w-72 flex-col gap-joined">
      <div className={rowClassName}>
        <Icon name="file-text" className="size-3.5 text-muted-foreground" />
        Close button variants
      </div>
      <SubItems aria-label="Under Close button variants">
        {["Default size", "Small size", "Icon only"].map((title) => (
          <SubItem key={title} className={rowClassName}>
            {title}
          </SubItem>
        ))}
      </SubItems>
    </div>
  );
}
