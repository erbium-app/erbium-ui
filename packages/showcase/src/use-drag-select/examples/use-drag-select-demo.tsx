import { Checkbox } from "@erbium/ui/components/checkbox";
import { Field, FieldLabel } from "@erbium/ui/components/field";
import { Icon } from "@erbium/ui/components/icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@erbium/ui/components/item";
import { useDragSelect } from "@erbium/ui/hooks/use-drag-select";
import { useId, useState } from "react";

const projects = [
  {
    color: "text-tag-orange",
    icon: "cloud",
    id: "gateway",
    issues: 30,
    name: "Cloud gateway",
  },
  {
    color: "text-tag-blue",
    icon: "cube",
    id: "reader",
    issues: 13,
    name: "Read platform",
  },
  {
    color: "text-tag-red",
    icon: "book-open-01",
    id: "knowledge",
    issues: 9,
    name: "Knowledge hub",
  },
  {
    color: "text-tag-purple",
    icon: "link-01",
    id: "integrations",
    issues: 27,
    name: "Integrations",
  },
  {
    color: "text-tag-magenta",
    icon: "dashboard-square-01",
    id: "admin",
    issues: 27,
    name: "Admin panel",
  },
  {
    color: "text-tag-cyan",
    icon: "database-01",
    id: "data",
    issues: 29,
    name: "Data layer",
  },
  {
    color: "text-tag-green",
    icon: "magic-wand-01",
    id: "generate",
    issues: 15,
    name: "Generate",
  },
  {
    color: "text-tag-blue",
    icon: "globe-02",
    id: "website",
    issues: 15,
    name: "Website",
  },
] as const;

const toggleSelection = (current: string[], id: string, checked: boolean) =>
  checked
    ? [...current, id]
    : current.filter((selectedId) => selectedId !== id);

export default function UseDragSelectExample() {
  const [selected, setSelected] = useState<string[]>([
    "gateway",
    "reader",
    "integrations",
    "admin",
    "generate",
    "website",
  ]);

  const idPrefix = useId();

  const dragSelect = useDragSelect({
    getSelection: () => selected,
    resolve(target, container) {
      const index = [...container.children].findIndex((item) =>
        item.contains(target)
      );

      return index === -1
        ? null
        : { index, selected: selected.includes(projects[index].id) };
    },
    selectRange({ start, end, selected: checked }, initial) {
      const range = new Set<string>(
        projects.slice(start, end + 1).map(({ id }) => id)
      );

      const others = initial.filter((id) => !range.has(id));

      setSelected(checked ? [...others, ...range] : others);
    },
  });

  return (
    <section className="w-[min(48rem,92vw)]" aria-label="Projects">
      <div className="flex justify-between px-3 pb-2 text-metadata text-muted-foreground">
        <span>Name</span>
        <span>Issues</span>
      </div>
      <ItemGroup render={<ul />} {...dragSelect}>
        {projects.map((project) => {
          const checkboxId = `${idPrefix}-${project.id}`;

          return (
            <Item
              render={<Field orientation="horizontal" render={<li />} />}
              key={project.id}

              size="sm"
              data-selected={selected.includes(project.id)}
              className="min-h-12"
            >
              <Checkbox
                id={checkboxId}
                checked={selected.includes(project.id)}
                aria-label={`Select ${project.name}`}
                onCheckedChange={(checked) => {
                  setSelected((current) =>
                    toggleSelection(current, project.id, checked)
                  );
                }}
              />
              <ItemMedia variant="icon">
                <span className={project.color}>
                  <Icon
                    name={project.icon}
                    className="size-4"
                    aria-hidden="true"
                  />
                </span>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>
                  <FieldLabel htmlFor={checkboxId} className="cursor-pointer">
                    {project.name}
                  </FieldLabel>
                </ItemTitle>
              </ItemContent>
              <ItemActions>
                <span className="text-muted-foreground tabular-nums">
                  {project.issues}
                </span>
              </ItemActions>
            </Item>
          );
        })}
      </ItemGroup>
    </section>
  );
}
