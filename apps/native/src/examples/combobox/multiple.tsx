import { ChipLabel } from "@erbium/ui-native/components/chip";
import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxChipsTrigger,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@erbium/ui-native/components/combobox";
import * as React from "react";

const languages = [
  "Arabic",
  "Dutch",
  "English",
  "German",
  "Persian",
  "Turkish",
];

const Example = () => {
  const [value, setValue] = React.useState<readonly string[]>([
    "English",
    "Persian",
  ]);

  return (
    <Combobox items={languages} multiple onValueChange={setValue} value={value}>
      <ComboboxChips>
        {value.map((language) => (
          <ComboboxChip key={language} value={language}>
            <ChipLabel>{language}</ChipLabel>
            <ComboboxChipRemove />
          </ComboboxChip>
        ))}
        <ComboboxChipsTrigger aria-label="Languages">Add…</ComboboxChipsTrigger>
      </ComboboxChips>
      <ComboboxContent aria-label="Languages">
        <ComboboxInput placeholder="Search languages" />
        <ComboboxEmpty>No language found.</ComboboxEmpty>
        <ComboboxList>
          {(language: string) => (
            <ComboboxItem key={language} value={language}>
              {language}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
};

export default Example;
