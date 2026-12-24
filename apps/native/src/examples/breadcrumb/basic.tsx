import { Breadcrumb } from "@erbium/ui-native/components/breadcrumb";

const Example = () => (
  <Breadcrumb
    className="self-center"
    currentPage="Invoice 24"
    items={[
      { href: "https://example.com", label: "Home" },
      { href: "https://example.com/billing", label: "Billing" },
      { href: "https://example.com/invoices", label: "Invoices" },
    ]}
  />
);

export default Example;
