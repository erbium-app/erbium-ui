import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@erbium/ui/components/combobox";
import * as React from "react";

const frameworks = [
  {
    label: "TanStack Start",
    value: "tanstack-start",
  },
  {
    label: "SvelteKit",
    value: "sveltekit",
  },
  {
    label: "Nuxt.js",
    value: "nuxt.js",
  },
  {
    label: "Remix",
    value: "remix",
  },
  {
    label: "Astro",
    value: "astro",
  },
];

export default function ComboboxExample() {
  const [value, setValue] = React.useState<(typeof frameworks)[number] | null>(
    null
  );

  return (
    <Combobox items={frameworks} value={value} onValueChange={setValue}>
      <ComboboxInput
        aria-label="Framework"
        className="w-50"
        placeholder="Select framework..."
        showClear
      />
      <ComboboxContent>
        <ComboboxEmpty className="py-6">No framework found.</ComboboxEmpty>
        <ComboboxList>
          {(framework: (typeof frameworks)[number]) => (
            <ComboboxItem key={framework.value} value={framework}>
              {framework.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
