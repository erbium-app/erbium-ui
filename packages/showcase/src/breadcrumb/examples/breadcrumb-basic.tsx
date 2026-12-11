import { Breadcrumb } from "@erbium/ui/components/breadcrumb";

export default function BreadcrumbBasicExample() {
  return (
    <Breadcrumb
      items={[
        { href: "/", label: "Home" },
        { href: "/docs/getting-started", label: "Getting started" },
      ]}
      currentPage="Breadcrumb"
    />
  );
}
