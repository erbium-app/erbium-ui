import { Icon } from "@erbium/ui-native/components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@erbium/ui-native/components/input-group";

const Example = () => (
  <InputGroup>
    <InputGroupTextarea aria-label="Message" placeholder="Write a message" />
    <InputGroupAddon align="block-end" className="justify-end">
      <InputGroupButton aria-label="Send" size="icon-sm" variant="default">
        <Icon name="arrow-up" />
      </InputGroupButton>
    </InputGroupAddon>
  </InputGroup>
);

export default Example;
