import { Button } from "@erbium/ui-native/components/button";
import { ButtonGroup } from "@erbium/ui-native/components/button-group";

const Example = () => (
  <ButtonGroup className="self-center">
    <Button variant="outline">Cut</Button>
    <Button variant="outline">Copy</Button>
    <Button variant="outline">Paste</Button>
  </ButtonGroup>
);

export default Example;
