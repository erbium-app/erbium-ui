import { Control } from "@erbium/ui-native/components/control";

const Example = () => (
  <Control.Section title="Appearance">
    <Control.Switch defaultChecked label="Dark mode" />
    <Control.Segmented
      defaultValue="m"
      label="Size"
      options={[
        { label: "S", value: "s" },
        { label: "M", value: "m" },
        { label: "L", value: "l" },
      ]}
    />
    <Control.Number
      defaultValue={80}
      formatValue={(value) => `${value}%`}
      label="Opacity"
    />
    <Control.Select
      defaultValue="sans"
      label="Font"
      options={[
        { label: "Sans", value: "sans" },
        { label: "Mono", value: "mono" },
      ]}
    />
    <Control.Text defaultValue="Erbium" label="Name" />
    <Control.Action label="Reset" />
  </Control.Section>
);

export default Example;
