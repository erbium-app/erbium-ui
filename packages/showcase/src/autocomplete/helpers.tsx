import {
  Autocomplete,
  AutocompleteCollection,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopup,
  AutocompleteSeparator,
  AutocompleteStatus,
  useAutocompleteFilter,
} from "@erbium/ui/components/autocomplete";
import { Field, FieldLabel } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { useId, useState } from "react";
import type { ReactNode } from "react";

const items = [
  { label: "Apple", value: "apple" },
  { label: "Banana", value: "banana" },
  { label: "Orange", value: "orange" },
  { label: "Grape", value: "grape" },
  { label: "Strawberry", value: "strawberry" },
  { label: "Mango", value: "mango" },
  { label: "Pineapple", value: "pineapple" },
  { label: "Kiwi", value: "kiwi" },
  { label: "Peach", value: "peach" },
  { label: "Pear", value: "pear" },
];

export const FruitAutocomplete = ({
  disabled,
  size,
  mode,
  autoHighlight,
  showClear,
  showTrigger,
  startAddon,
}: {
  disabled?: boolean;
  size?: "sm" | "default" | "lg";
  mode?: "list" | "inline" | "both";
  autoHighlight?: boolean;
  showClear?: boolean;
  showTrigger?: boolean;
  startAddon?: ReactNode;
}) => (
  <Autocomplete
    items={items}
    disabled={disabled}
    mode={mode}
    autoHighlight={autoHighlight}
  >
    <AutocompleteInput
      aria-label="Search fruits"
      placeholder="Search fruits…"
      size={size}
      showClear={showClear}
      showTrigger={showTrigger}
      startAddon={startAddon}
    />
    <AutocompletePopup>
      <AutocompleteEmpty>No fruits found.</AutocompleteEmpty>
      <AutocompleteList>
        {(item: (typeof items)[number]) => (
          <AutocompleteItem key={item.value} value={item}>
            {item.label}
          </AutocompleteItem>
        )}
      </AutocompleteList>
    </AutocompletePopup>
  </Autocomplete>
);

export const LabeledAutocomplete = () => {
  const id = useId();

  return (
    <Autocomplete items={items}>
      <Field className="w-64 items-start">
        <FieldLabel htmlFor={id}>Fruits</FieldLabel>
        <AutocompleteInput
          id={id}
          aria-label="Search fruits"
          placeholder="Search fruits…"
        />
      </Field>
      <AutocompletePopup>
        <AutocompleteEmpty>No fruits found.</AutocompleteEmpty>
        <AutocompleteList>
          {(item: (typeof items)[number]) => (
            <AutocompleteItem key={item.value} value={item}>
              {item.label}
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompletePopup>
    </Autocomplete>
  );
};

const tags = [
  { group: "Status", label: "Open" },
  { group: "Status", label: "In progress" },
  { group: "Status", label: "Blocked" },
  { group: "Priority", label: "Low" },
  { group: "Priority", label: "High" },
  { group: "Team", label: "Design" },
  { group: "Team", label: "Frontend" },
  { group: "Team", label: "Platform" },
];

const tagGroups = ["Status", "Priority", "Team"].map((group) => ({
  group,
  items: tags.filter((tag) => tag.group === group),
}));

export const GroupedAutocomplete = () => (
  <Autocomplete items={tagGroups} itemToStringValue={(group) => group.group}>
    <AutocompleteInput aria-label="Search tags" placeholder="Search tags…" />
    <AutocompletePopup>
      <AutocompleteEmpty>No tags found.</AutocompleteEmpty>
      <AutocompleteList>
        {(group: (typeof tagGroups)[number]) => (
          <AutocompleteGroup key={group.group} items={group.items}>
            <AutocompleteGroupLabel>{group.group}</AutocompleteGroupLabel>
            <AutocompleteCollection>
              {(tag: (typeof tags)[number]) => (
                <AutocompleteItem key={tag.label} value={tag}>
                  {tag.label}
                </AutocompleteItem>
              )}
            </AutocompleteCollection>
            {group.group !== "Team" && <AutocompleteSeparator />}
          </AutocompleteGroup>
        )}
      </AutocompleteList>
    </AutocompletePopup>
  </Autocomplete>
);

const languages = [
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "C#",
  "C++",
  "Go",
  "Rust",
  "Ruby",
  "Swift",
];

export const LimitedAutocomplete = () => {
  const [value, setValue] = useState("");
  const { contains } = useAutocompleteFilter({ sensitivity: "base" });

  const matches = languages.filter(
    (language) => !value || contains(language, value)
  );

  return (
    <Autocomplete
      items={languages}
      limit={4}
      value={value}
      onValueChange={setValue}
    >
      <AutocompleteInput
        aria-label="Search languages"
        placeholder="Search languages…"
      />
      <AutocompletePopup>
        <AutocompleteEmpty>No languages found.</AutocompleteEmpty>
        <AutocompleteList>
          {(language: string) => (
            <AutocompleteItem key={language} value={language}>
              {language}
            </AutocompleteItem>
          )}
        </AutocompleteList>
        {matches.length > 4 && (
          <AutocompleteStatus>
            +{matches.length - 4} more (keep typing to narrow down)
          </AutocompleteStatus>
        )}
      </AutocompletePopup>
    </Autocomplete>
  );
};

export const FormAutocomplete = () => {
  const id = useId();
  const form = useAppForm({ defaultValues: { fruit: "" } });

  return (
    <Form form={form} className="flex w-64 flex-col gap-group">
      <form.AppField
        name="fruit"
        validators={{
          onDynamic: ({ value }) =>
            value.trim() ? undefined : "Enter a favorite fruit.",
        }}
      >
        {(field) => (
          <field.Field required>
            <FieldLabel htmlFor={id}>Favorite fruit</FieldLabel>
            <Autocomplete
              items={items}
              required
              value={field.state.value}
              onValueChange={field.handleChange}
            >
              <AutocompleteInput
                id={id}
                onBlur={field.handleBlur}
                placeholder="Choose a fruit…"
              />
              <AutocompletePopup>
                <AutocompleteEmpty>No fruits found.</AutocompleteEmpty>
                <AutocompleteList>
                  {(item: (typeof items)[number]) => (
                    <AutocompleteItem key={item.value} value={item}>
                      {item.label}
                    </AutocompleteItem>
                  )}
                </AutocompleteList>
              </AutocompletePopup>
            </Autocomplete>
            <field.FieldError />
          </field.Field>
        )}
      </form.AppField>
      <form.SubmitButton>Submit</form.SubmitButton>
    </Form>
  );
};
