import { Button } from "@erbium/ui-native/components/button";
import { ButtonGroup } from "@erbium/ui-native/components/button-group";
import { Icon } from "@erbium/ui-native/components/icon";

const Example = () => (
  <ButtonGroup className="self-center" orientation="vertical">
    <Button aria-label="Zoom in" size="icon" variant="outline">
      <Icon name="zoom-in" />
    </Button>
    <Button aria-label="Zoom out" size="icon" variant="outline">
      <Icon name="zoom-out" />
    </Button>
  </ButtonGroup>
);

export default Example;
