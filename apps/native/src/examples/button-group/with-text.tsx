import { Button } from "@erbium/ui-native/components/button";
import {
  ButtonGroup,
  ButtonGroupText,
} from "@erbium/ui-native/components/button-group";
import { Icon } from "@erbium/ui-native/components/icon";

const Example = () => (
  <ButtonGroup className="self-center">
    <ButtonGroupText>erbium.app/f/24</ButtonGroupText>
    <Button aria-label="Copy" size="icon" variant="outline">
      <Icon name="copy" />
    </Button>
  </ButtonGroup>
);

export default Example;
