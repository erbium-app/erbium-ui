import { ChipMedia } from "@erbium/ui/components/chip";
import {
  ContextMenu,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import { Icon } from "@erbium/ui/components/icon";
import {
  Workspace,
  WorkspaceDragTitle,
  WorkspaceTab,
  WorkspaceTabClose,
  WorkspaceTabCloseItem,
  WorkspaceTabCloseOthersItem,
  WorkspaceTabMenuContent,
  WorkspaceTabMoveToSideItem,
  WorkspaceTabRenameItem,
  WorkspaceTabTitle,
  WorkspaceTabTrigger,
} from "@erbium/ui/components/workspace";
import type {
  TabNode,
  WorkspaceModelInput,
  WorkspaceProps,
} from "@erbium/ui/components/workspace";

interface Page {
  icon: "app-window" | "code" | "image-01";
}

const page = (
  id: string,
  title: string,
  icon: Page["icon"]
): TabNode<Page> => ({ id, title, data: { icon } });

const model: WorkspaceModelInput<Page> = {
  version: 1,
  root: {
    type: "split",
    orientation: "horizontal",
    children: [
      {
        type: "tabset",
        tabs: [
          page("roadmap", "Erbium UI roadmap", "app-window"),
          page("status", "Moving the status menu to settings", "code"),
        ],
      },
      {
        type: "tabset",
        tabs: [page("avatar", "Project avatar test", "image-01")],
      },
    ],
  },
};

const renderTab: WorkspaceProps<Page>["renderTab"] = (tab, props) => (
  <WorkspaceTab tab={tab}>
    <ContextMenu>
      <ContextMenuTrigger render={<WorkspaceTabTrigger {...props} />}>
        <ChipMedia>
          <Icon name={tab.data.icon} />
        </ChipMedia>
        <WorkspaceTabTitle />
        <WorkspaceTabClose />
      </ContextMenuTrigger>
      <WorkspaceTabMenuContent>
        <WorkspaceTabRenameItem />
        <WorkspaceTabMoveToSideItem />
        <WorkspaceTabCloseItem />
        <WorkspaceTabCloseOthersItem />
      </WorkspaceTabMenuContent>
    </ContextMenu>
  </WorkspaceTab>
);

// Follows the pointer while a tab is dragged.
const renderDragPreview = (tab: TabNode<Page>) => (
  <>
    <Icon name={tab.data.icon} className="size-control-icon shrink-0" />
    <WorkspaceDragTitle>{tab.title}</WorkspaceDragTitle>
  </>
);

const renderTabContent = (tab: TabNode<Page>) => (
  <div className="p-panel text-subtitle">{tab.title}</div>
);

export default function WorkspaceOverviewExample() {
  return (
    <div className="h-80 w-full max-w-3xl min-w-0 rounded-lg border">
      <Workspace<Page>
        defaultModel={model}
        renderDragPreview={renderDragPreview}
        renderTab={renderTab}
        renderTabContent={renderTabContent}
        tabsetMinWidth="12rem"
      />
    </div>
  );
}
