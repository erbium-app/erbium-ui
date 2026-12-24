/* What a search field and its list agree on: groups, labels and which items match. */

/** Items under one heading. Any object with a list of `items` counts as a group. */
interface ComboboxGroupItems<TItem> {
  items: readonly TItem[];
}

/** What an item may be: text, a number, or an object with a label. */
type ComboboxItemValue = number | object | string;

const isGroup = <TItem extends ComboboxItemValue>(
  item: ComboboxGroupItems<TItem> | TItem
): item is ComboboxGroupItems<TItem> =>
  item instanceof Object && "items" in item && Array.isArray(item.items);

/** The text of an item: its `label`, or its `value`, or the item itself. */
// oxlint-disable-next-line anti-slop/no-object-parameters -- items are the consumer's; only a `label` or `value` is read from them.
const labelOf = (item: ComboboxItemValue): string => {
  if (!(item instanceof Object)) {
    return String(item);
  }

  if ("label" in item) {
    return String(item.label);
  }

  return "value" in item ? String(item.value) : "";
};

const marks = /\p{M}/gu;

/** Letters without case or accents, so "cafe" finds "Café". */
const fold = (text: string) =>
  text.normalize("NFD").replaceAll(marks, "").toLocaleLowerCase().trim();

type ComboboxFilter<TItem> = (
  item: TItem,
  query: string,
  itemToString: (item: TItem) => string
) => boolean;

/** Whether the text holds the search, whatever the case and accents. */
const includesText = (text: string, query: string) =>
  fold(text).includes(fold(query));

const contains = <TItem>(
  item: TItem,
  query: string,
  itemToString: (item: TItem) => string
) => includesText(itemToString(item), query);

interface FilterOptions<TItem> {
  /** `null` keeps every item, for a search that runs elsewhere. */
  filter: ComboboxFilter<TItem> | null;
  itemToString: (item: TItem) => string;
  /** The most items to show. */
  limit: number;
  query: string;
}

/** The items that match, in their groups. A group without a match goes. */
const filterItems = <TItem extends ComboboxItemValue>(
  items: readonly (ComboboxGroupItems<TItem> | TItem)[],
  { filter, itemToString, limit, query }: FilterOptions<TItem>
): (ComboboxGroupItems<TItem> | TItem)[] => {
  let left = limit;

  const take = (list: readonly TItem[]) => {
    const matches =
      filter === null || query.trim() === ""
        ? list
        : list.filter((item) => filter(item, query, itemToString));

    const taken = matches.slice(0, left);
    left -= taken.length;

    return taken;
  };

  return items.flatMap<ComboboxGroupItems<TItem> | TItem>((item) => {
    if (!isGroup(item)) {
      return take([item]);
    }

    const taken = take(item.items);

    return taken.length === 0 ? [] : [{ ...item, items: taken }];
  });
};

/** Every item without its group. */
const flattenItems = <TItem extends ComboboxItemValue>(
  items: readonly (ComboboxGroupItems<TItem> | TItem)[]
): TItem[] =>
  items.flatMap((item) => (isGroup(item) ? [...item.items] : [item]));

export { contains, filterItems, flattenItems, includesText, labelOf };

export type { ComboboxFilter, ComboboxGroupItems, ComboboxItemValue };
