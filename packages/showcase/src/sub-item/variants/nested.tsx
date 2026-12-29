import { Icon } from "@erbium/ui/components/icon";
import { SubItem, SubItems } from "@erbium/ui/components/sub-item";

const Row = ({ children }: { children: string }) => (
  <div className="flex row-size w-full items-center gap-tight text-control">
    <Icon name="file-text" className="size-3.5 text-muted-foreground" />
    {children}
  </div>
);

// The rows inside have padding of their own, so the indent leaves it out.
const nestedClassName = "[--sub-item-indent:1.5rem]";

export default function SubItemNestedExample() {
  return (
    <div className="flex w-72 flex-col gap-joined">
      <Row>Control sizes</Row>
      <SubItems aria-label="Under Control sizes" className={nestedClassName}>
        <SubItem>
          <Row>Buttons</Row>
          <SubItems aria-label="Under Buttons" className={nestedClassName}>
            <SubItem>
              <Row>Close button</Row>
            </SubItem>
            <SubItem>
              <Row>Icon button</Row>
            </SubItem>
          </SubItems>
        </SubItem>
        <SubItem>
          <Row>Inputs</Row>
        </SubItem>
      </SubItems>
    </div>
  );
}
