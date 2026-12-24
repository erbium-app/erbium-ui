import { Breadcrumb } from "@erbium/ui-native/components/breadcrumb";

const Example = () => (
  <Breadcrumb
    className="self-center"
    currentPage="Billing"
    items={[{ href: "https://example.com", label: "Home" }]}
  />
);

export default Example;
