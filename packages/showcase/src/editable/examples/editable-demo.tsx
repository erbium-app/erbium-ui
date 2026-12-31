import { Breadcrumb } from "@erbium/ui/components/breadcrumb";
import { Button } from "@erbium/ui/components/button";
import {
  Editable,
  EditableInput,
  EditableLabel,
  EditableLabelGroup,
  EditablePreview,
} from "@erbium/ui/components/editable";
import { Icon } from "@erbium/ui/components/icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@erbium/ui/components/item";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuList,
  MenuRenameItem,
  MenuSeparator,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import {
  SidebarItem,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarItemMenu,
  SidebarItemRename,
  SidebarList,
  SidebarNav,
  SidebarSection,
  SidebarSectionLabel,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

interface Document {
  id: string;
  name: string;
  edited: string;
}

interface Project {
  id: string;
  name: string;
  description: string;
  documents: readonly Document[];
}

const atlas: Project = {
  id: "atlas",
  name: "Atlas redesign",
  description: "New navigation and account pages for the web app",
  documents: [
    { id: "brief", name: "Project brief", edited: "Edited 2 hours ago" },
    {
      id: "interviews",
      name: "Customer interview notes",
      edited: "Edited yesterday",
    },
    { id: "rollout", name: "Rollout plan", edited: "Edited on Monday" },
  ],
};

const initialProjects: readonly Project[] = [
  atlas,
  {
    id: "beacon",
    name: "Beacon onboarding",
    description: "",
    documents: [
      { id: "emails", name: "Welcome emails", edited: "Edited last week" },
    ],
  },
  {
    id: "comet",
    name: "Comet billing",
    description: "Usage-based plans and invoices",
    documents: [
      { id: "pricing", name: "Pricing table", edited: "Edited in March" },
    ],
  },
];

/* The name shares a group with the menu, so Rename edits it in place. */
const DocumentRow = ({
  document,
  onRename,
  onDelete,
}: {
  document: Document;
  onRename: (name: string) => void;
  onDelete: () => void;
}) => (
  <EditableLabelGroup>
    <Item size="sm">
      <ItemMedia variant="icon">
        <Icon name="file-01" />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          <EditableLabel
            label="Document name"
            maxLength={120}
            triggerMode="doubleClick"
            value={document.name}
            onRename={onRename}
          />
        </ItemTitle>
        <ItemDescription>{document.edited}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Menu>
          <MenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Actions for ${document.name}`}
              />
            }
          >
            <Icon name="more-horizontal" />
          </MenuTrigger>
          <MenuContent align="end">
            <MenuList>
              <MenuRenameItem />
              <MenuSeparator />
              <MenuItem variant="error" onClick={onDelete}>
                Delete
              </MenuItem>
            </MenuList>
          </MenuContent>
        </Menu>
      </ItemActions>
    </Item>
  </EditableLabelGroup>
);

export default function EditableExample() {
  const [projects, setProjects] = useState(initialProjects);
  const [openId, setOpenId] = useState(atlas.id);
  const open = projects.find(({ id }) => id === openId) ?? atlas;

  const update = (id: string, change: Partial<Project>) => {
    setProjects((current) =>
      current.map((project) =>
        project.id === id ? { ...project, ...change } : project
      )
    );
  };

  return (
    <div className="@container w-full">
      <div className="mx-auto flex min-h-104 w-full max-w-4xl overflow-hidden rounded-lg border">
        <div className="hidden w-60 shrink-0 border-e bg-sidebar py-2 text-sidebar-foreground @2xl:block">
          <SidebarNav label="Projects">
            <SidebarSection>
              <SidebarSectionLabel>Projects</SidebarSectionLabel>
              <SidebarList>
                {projects.map(({ id, name }) => (
                  <SidebarItem key={id} value={id}>
                    <SidebarItemButton
                      active={id === open.id}
                      onClick={() => {
                        setOpenId(id);
                      }}
                    >
                      <SidebarItemLabel>{name}</SidebarItemLabel>
                    </SidebarItemButton>
                    <SidebarItemRename
                      label="Project name"
                      maxLength={80}
                      value={name}
                      onRename={(next) => {
                        update(id, { name: next });
                      }}
                    />
                    <SidebarItemMenu>
                      <MenuList>
                        <MenuRenameItem />
                      </MenuList>
                    </SidebarItemMenu>
                  </SidebarItem>
                ))}
              </SidebarList>
            </SidebarSection>
          </SidebarNav>
        </div>

        {/* Another project's fields start afresh. */}
        <div key={open.id} className="flex min-w-0 flex-1 flex-col">
          <div className="border-b px-6 py-3">
            <Breadcrumb
              items={[{ href: "#projects", label: "Projects" }]}
              currentPage={open.name}
            />
          </div>
          <div className="flex flex-col gap-section p-6">
            <div className="flex flex-col gap-tight">
              <h2 className="text-title">
                <EditableLabel
                  label="Project name"
                  maxLength={80}
                  value={open.name}
                  onRename={(name) => {
                    update(open.id, { name });
                  }}
                />
              </h2>
              <Editable
                className="w-full rounded-sm text-caption text-muted-foreground outline-offset-2 outline-ring has-focus-visible:not-data-editing:outline-2"
                placeholder="Add a description"
                value={open.description}
                onValueChange={(description) => {
                  update(open.id, { description });
                }}
              >
                <EditablePreview />
                <EditableInput
                  aria-label="Project description"
                  maxLength={160}
                />
              </Editable>
            </div>
            <section
              aria-labelledby="editable-documents"
              className="flex flex-col gap-related"
            >
              <h3 id="editable-documents" className="text-subtitle">
                Documents
              </h3>
              {open.documents.length === 0 ? (
                <p className="text-caption text-muted-foreground">
                  No documents yet.
                </p>
              ) : (
                <ItemGroup variant="panel">
                  {open.documents.map((document) => (
                    <DocumentRow
                      key={document.id}
                      document={document}
                      onRename={(name) => {
                        update(open.id, {
                          documents: open.documents.map((other) =>
                            other.id === document.id
                              ? { ...other, name }
                              : other
                          ),
                        });
                      }}
                      onDelete={() => {
                        update(open.id, {
                          documents: open.documents.filter(
                            ({ id }) => id !== document.id
                          ),
                        });
                      }}
                    />
                  ))}
                </ItemGroup>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
