import {
  Combobox,
  createComboboxItems,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
} from "@erbium/ui/components/combobox";
import { useState } from "react";

const projects = [
  {
    description: "Shared components and foundations",
    id: "design",
    name: "Design system",
  },
  { description: "Guides and examples", id: "docs", name: "Documentation" },
  { description: "Product experience", id: "website", name: "Website" },
] as const;

const items = createComboboxItems(projects, {
  getLabel: (project) => project.name,
  getValue: (project) => project.id,
});

export default function ItemCollectionExample() {
  const [value, setValue] = useState<(typeof projects)[number]["id"] | null>(
    "design"
  );

  return (
    <div className="grid gap-related">
      <Combobox
        items={items}
        value={value}
        onValueChange={setValue}
        autoHighlight
      >
        <ComboboxInput
          aria-label="Project"
          className="w-64"
          placeholder="Choose a project"
        />
        <ComboboxContent className="w-72">
          <ComboboxEmpty>No projects found.</ComboboxEmpty>
          <ComboboxList>
            {(project: (typeof projects)[number]) => (
              <ComboboxItem key={project.id} value={project.id}>
                <span className="grid gap-tight">
                  <span>{project.name}</span>
                  <span className="text-caption text-muted-foreground">
                    {project.description}
                  </span>
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <output className="text-caption text-muted-foreground">
        Saved project ID: {value ?? "none"}
      </output>
    </div>
  );
}
