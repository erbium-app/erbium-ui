import { Matrix } from "@erbium/ui/blocks/matrix";
import type { MatrixProps } from "@erbium/ui/blocks/matrix";
import {
  SidebarItem,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRoot,
  SidebarSection,
  SidebarSectionLabel,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

type AgentState =
  | "idle"
  | "thinking"
  | "working"
  | "waiting"
  | "done"
  | "failed";

// What an agent's state looks like belongs to the app, beside the state itself.
const stateMatrix: Record<AgentState, MatrixProps> = {
  done: {
    "aria-label": "Done",
    className: "text-success",
    motion: "bloom",
    playback: "once",
  },
  failed: {
    "aria-label": "Failed",
    className: "text-error",
    motion: "stutter",
    playback: "once",
  },
  // At rest, it still holds the icon column, so every title starts at the same place.
  idle: {
    className: "text-muted-foreground",
    motion: "breathe",
    playback: "stopped",
  },
  thinking: { "aria-label": "Thinking", motion: "spiral" },
  waiting: {
    "aria-label": "Needs approval",
    className: "text-warning",
    motion: "knock",
  },
  working: { "aria-label": "Working", motion: "columns" },
};

const agents: { title: string; state: AgentState }[] = [
  { state: "thinking", title: "Plan the billing migration" },
  { state: "working", title: "Fix the sign-in redirect" },
  { state: "waiting", title: "Push the release branch" },
  { state: "done", title: "Update the changelog" },
  { state: "failed", title: "Upgrade the test runner" },
  { state: "idle", title: "Rename the settings page" },
];

export default function MatrixSidebarExample() {
  const [current, setCurrent] = useState("Fix the sign-in redirect");

  return (
    <SidebarRoot className="relative h-full min-h-80 w-full overflow-hidden rounded-lg border contain-layout">
      <SidebarPanel collapsible="none" className="absolute h-full">
        <SidebarNav label="Agents">
          <SidebarSection>
            <SidebarSectionLabel>Agents</SidebarSectionLabel>
            <SidebarList>
              {agents.map(({ state, title }) => (
                <SidebarItem key={title} value={title}>
                  <SidebarItemButton
                    active={title === current}
                    onClick={() => {
                      setCurrent(title);
                    }}
                  >
                    <Matrix {...stateMatrix[state]} />
                    <SidebarItemLabel>{title}</SidebarItemLabel>
                  </SidebarItemButton>
                </SidebarItem>
              ))}
            </SidebarList>
          </SidebarSection>
        </SidebarNav>
      </SidebarPanel>
    </SidebarRoot>
  );
}
