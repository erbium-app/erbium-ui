import {
  Autocomplete,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompletePopup,
  AutocompleteTrigger,
  AutocompleteValue,
} from "@erbium/ui-native/components/autocomplete";

const titles = ["Designer", "Developer", "Editor", "Engineer", "Producer"];

const Example = () => (
  <Autocomplete items={titles}>
    <AutocompleteTrigger aria-label="Job title" showClear>
      <AutocompleteValue placeholder="Job title" />
    </AutocompleteTrigger>
    <AutocompletePopup aria-label="Job title">
      <AutocompleteInput aria-label="Job title" placeholder="Job title" />
      <AutocompleteList>
        {(title: string) => (
          <AutocompleteItem key={title} value={title}>
            {title}
          </AutocompleteItem>
        )}
      </AutocompleteList>
    </AutocompletePopup>
  </Autocomplete>
);

export default Example;
