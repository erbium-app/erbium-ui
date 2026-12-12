import SidebarExample from "#sidebar/examples/sidebar-demo";

/* Starts collapsed to icons. Hover an icon for its label, or press Mod+B to expand. */
export default function SidebarIconCollapseExample() {
  return <SidebarExample collapsible="icon" defaultOpen={false} />;
}
