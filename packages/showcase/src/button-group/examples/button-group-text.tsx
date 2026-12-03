import {
  ButtonGroup,
  ButtonGroupText,
} from "@erbium/ui/components/button-group";
import { Input } from "@erbium/ui/components/input";

export default function ButtonGroupTextExample() {
  return (
    <ButtonGroup>
      <ButtonGroupText>https://</ButtonGroupText>
      <Input aria-label="Domain" placeholder="example.com" className="w-48" />
    </ButtonGroup>
  );
}
