import { ChipRemove } from "@erbium/ui/components/chip";
import { Icon } from "@erbium/ui/components/icon";
import {
  Tabs,
  TabsChip,
  TabsContent,
  TabsList,
} from "@erbium/ui/components/tabs";
import { useRef, useState } from "react";

const sections = ["Overview", "Activity", "Issues"];

export default function TabsChipsExample() {
  const [open, setOpen] = useState(true);
  const [project, setProject] = useState("roadmap");
  const roadmap = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    setProject("roadmap");
    roadmap.current?.focus();
  };

  return (
    <Tabs
      className="w-full max-w-md"
      value={project}
      onValueChange={setProject}
    >
      <TabsList aria-label="Projects" variant="chips">
        <TabsChip
          ref={roadmap}
          value="roadmap"
          media={<Icon name="app-window" />}
        >
          Erbium UI roadmap
        </TabsChip>
        {open && (
          <TabsChip
            value="status"
            media={<Icon name="code" />}
            close={
              <ChipRemove
                visibility="hover"
                aria-label="Close status menu"
                onClick={close}
              />
            }
          >
            Moving status menu to the project settings
          </TabsChip>
        )}
      </TabsList>
      <TabsContent value="roadmap">
        <Tabs defaultValue="Overview">
          <TabsList aria-label="Roadmap" variant="chips">
            {sections.map((section) => (
              <TabsChip key={section} value={section} radius="pill">
                {section}
              </TabsChip>
            ))}
          </TabsList>
          {sections.map((section) => (
            <TabsContent key={section} value={section}>
              {section}
            </TabsContent>
          ))}
        </Tabs>
      </TabsContent>
      {open && <TabsContent value="status">Project settings</TabsContent>}
    </Tabs>
  );
}
