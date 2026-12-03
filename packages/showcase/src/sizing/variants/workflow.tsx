import { FilterBar } from "@erbium/ui/blocks/filters";
import { Button } from "@erbium/ui/components/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@erbium/ui/components/card";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuList,
} from "@erbium/ui/components/dropdown-menu";
import { Form, useAppForm } from "@erbium/ui/components/form";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@erbium/ui/components/table";
import { useListFilters } from "@erbium/ui/hooks/use-filters";
import type { ListFilterField } from "@erbium/ui/hooks/use-filters";
import { useState } from "react";

interface Project {
  id: number;
  name: string;
}

const fields = {
  name: {
    label: "Project name",
    type: "text",
    value: (project) => project.name,
  },
} satisfies Record<string, ListFilterField<Project>>;

export default function WorkflowExample() {
  const [projects, setProjects] = useState([
    { id: 0, name: "Design system" },
    { id: 1, name: "Documentation" },
  ]);

  const { filters, items: visibleProjects } = useListFilters({
    fields,
    items: projects,
  });

  const form = useAppForm({
    defaultValues: { name: "" },
    onSubmit: ({ value, formApi }) => {
      setProjects((current) => [
        ...current,
        { id: current.length, name: value.name.trim() },
      ]);
      formApi.reset();
    },
  });

  return (
    <div className="p-panel">
      <Card>
        <CardHeader>
          <CardTitle>Workspace projects</CardTitle>
          <CardDescription>
            Related controls wrap together; validation and longer content grow
            in place.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-section">
          <div className="flex flex-wrap items-center gap-related">
            <FilterBar filters={filters} />
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" />}>
                Workspace actions
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuList>
                  <DropdownMenuItem
                    onClick={() => {
                      setProjects((current) =>
                        current.toSorted((a, b) => a.name.localeCompare(b.name))
                      );
                    }}
                  >
                    Sort projects by name
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled>
                    Archive workspace
                  </DropdownMenuItem>
                </DropdownMenuList>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Form form={form} className="grid gap-related">
            <form.AppField
              name="name"
              validators={{
                onDynamic: ({ value }) =>
                  value.trim()
                    ? undefined
                    : "Enter a project name before creating it.",
              }}
            >
              {(field) => (
                <field.TextField
                  label="Project name"
                  placeholder="Name your project"
                  required
                />
              )}
            </form.AppField>
            <form.SubmitButton className="justify-self-start">
              Create project
            </form.SubmitButton>
          </Form>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleProjects.map(({ id, name }) => (
                <TableRow key={id}>
                  <TableCell className="whitespace-normal">{name}</TableCell>
                  <TableCell className="text-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            aria-label={`Actions for ${name}`}
                          />
                        }
                      >
                        Actions
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuList>
                          <DropdownMenuItem
                            onClick={() => {
                              form.setFieldValue("name", name);
                            }}
                          >
                            Use name in new project
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled>
                            Archive project
                          </DropdownMenuItem>
                        </DropdownMenuList>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
