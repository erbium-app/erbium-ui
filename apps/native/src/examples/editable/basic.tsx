import {
  Editable,
  EditableInput,
  EditablePreview,
} from "@erbium/ui-native/components/editable";

const Example = () => (
  <Editable
    className="self-center"
    defaultValue="Lisbon trip"
    placeholder="Untitled"
  >
    <EditablePreview />
    <EditableInput aria-label="Project name" />
  </Editable>
);

export default Example;
