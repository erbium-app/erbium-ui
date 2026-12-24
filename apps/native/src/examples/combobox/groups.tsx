import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@erbium/ui-native/components/combobox";

const food = [
  { items: ["Fig", "Pear", "Quince"], label: "Fruit" },
  { items: ["Fennel", "Leek", "Radish"], label: "Vegetables" },
];

const Example = () => (
  <Combobox items={food}>
    <ComboboxTrigger aria-label="Ingredient">
      <ComboboxValue placeholder="Pick an ingredient" />
    </ComboboxTrigger>
    <ComboboxContent aria-label="Ingredients">
      <ComboboxInput placeholder="Search ingredients" />
      <ComboboxEmpty>Nothing found.</ComboboxEmpty>
      <ComboboxList>
        {(group: (typeof food)[number]) => (
          <ComboboxGroup items={group.items} key={group.label}>
            <ComboboxLabel>{group.label}</ComboboxLabel>
            <ComboboxCollection>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxCollection>
          </ComboboxGroup>
        )}
      </ComboboxList>
    </ComboboxContent>
  </Combobox>
);

export default Example;
