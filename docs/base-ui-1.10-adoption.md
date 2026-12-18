# Base UI 1.10 adoption audit

Compared the installed `@base-ui/react@1.10.0` (with `@base-ui/utils@0.6.0`) with the local source at `/Volumes/AlirezaDev/Codes/Packages/base-ui` and its [release notes](https://base-ui.com/react/overview/releases/v1-10-0).

## Breaking changes

| Change | Where it touches us | Result |
| --- | --- | --- |
| `Menu.RadioGroup` is generic over its value (#6103) | `Cascader.Level` passes `null` for "nothing selected" and a `string` from the change handler, which no longer type-checks. | Typed as `Menu.RadioGroup<string \| null>`. The group stays controlled, and the handler narrows `null`. |
| `query` removed from the derived items context of Autocomplete and Combobox (#6060) | No use of the derived items context in `packages/ui` or `packages/react`. | None. |
| `aria-readonly` removed from `Combobox.Chip` (#6544) | `surfaces.css` selects `aria-readonly` on the combobox input, not on chips. | None. |
| `transitionStatus` excluded from Toast `add()` options (#6433) | `toast.tsx` only reads `transitionStatus` from existing toasts. | None. |
| `data-disabled` reflects a part's own `disabled` on Accordion, Collapsible and Slider (#6067) | Wrappers already style `data-disabled:`, as the Base UI styling rule requires. | None. |
| Radio Group skips the tab stop when disabled or when the checked radio is disabled (#6022, #6193) | Wrappers render the primitive's roving focus. | Arrives through the dependency. |

Types, the 215 `packages/ui` tests and the 626 `packages/react` tests pass on 1.10.0. Peer range of `packages/react` is now `^1.10.0`.

## Features

| Feature | Adoption |
| --- | --- |
| Password Field (preview) | `PasswordInput` now composes Base UI's Password Field (`Root`, `Group`, `Input`, `Toggle`, `ToggleIndicator`) instead of its own visibility state, caret restore, form listeners and id mirroring. `visible`, `defaultVisible` and `onVisibleChange` are renamed `revealed`, `defaultRevealed` and `onRevealedChange` everywhere, with no aliases. The change reasons are Base UI's: `none`, `form-submit`, `form-reset`. |
| Select filtering (preview) | `Select` takes `searchable`, like `Menu`. It wraps the root in `Select.FilterProvider` and adds `SelectSearch`, `SelectEmpty` and `SelectList`. A searchable select opens below its trigger and has no scroll arrows. |
| Listbox (preview) | Not built. It has no form value and no Field integration, and it is an always-visible list, so it is a new component. Parts and API need agreeing first. |

### Workarounds replaced by the searchable Select

Before filtering existed, a searchable value behind a button was built from other parts. The audit covered every `Command`, `Combobox`, `Autocomplete`, searchable `Menu` and radio-menu use in `packages`, `apps` and the showcase.

| Was | Now |
| --- | --- |
| Editor code block language picker: a `Menu` with a radio group of 14 languages | `Select searchable` with a ghost trigger. Plain text maps to `null` as before. |
| Combobox `popup` variant, and the overview, item-collection and async-search examples: a `ComboboxTrigger` button with `ComboboxSearchInput` | The popup variant is removed in favor of the Select `searchable` variant. The other three keep Combobox, which owns object values, ID collections and async `Status`, and use `ComboboxInput`. |
| `ComboboxSearchInput`, only used by those examples | Removed, with no alias. |

Left as they are, on purpose:

- The docs shell's `Command` is a command palette, not a value picker.
- The drawer `search-and-controls` example filters an inline list inside a sheet, which a popup-based Select cannot do.
- Filter operator menus, sidebar and button-group radio menus are short preference choices inside a menu.
- Selects with short lists (months, years, departments, rows per page) gain nothing from search.

### Behavior that changed with Password Field

- Resetting the form restores the initial visibility. Before, it always hid the password.
- A shown password renders `autocomplete="off"`.
- A pointer press keeps focus only when the input is already focused. Before, it also focused the input.
- The caret is no longer saved and restored around the type change.

### Preview naming

Base UI exports `PasswordFieldPreview` and `ListboxPreview` until the components are stable. The import in `password-input.tsx` aliases it to `PasswordFieldPrimitive`, so the rename is one line.

## Fixed while adopting

The searchable select showed no hover or keyboard highlight. `SelectItem` styled `focus:`, but a filterable popup keeps focus in the search input, so items never take focus. Base UI marks the active item with `data-highlighted`, so `SelectItem` styles that, as `ComboboxItem` does.

## Hand-written behavior kept, and why

The 1.10 changes to dismissal, id registration and keyboard handling were checked against our wrappers. Dialog, Popover, Drawer, Toast and Tooltip wrappers already render the primitives without their own Escape, outside-press or id code. What remains is domain logic with no upstream equivalent:

- `Cascader` level keys and `stopPropagation`: moving back a level is not a Base UI menu action.
- `SelectionPopover` and the editor link popover read Base UI's dismissal reasons to restore the selection or the editor focus. They consume the reasons and do not replace them.
- `ReferencePreview` captures Escape to arbitrate between a hover card and the editor. It was not removed because the upstream fix covers popups, not that pairing, and it cannot be checked without a browser.
- `MenuSearchProvider` and `SelectSearchProvider` hold the query only to avoid the Clear button focusing the input. Upstream's `Clear` still focuses it in 1.10.
- `NumberField` keeps its generated id for the scrub-area label's `htmlFor`, which Base UI does not expose.

## Scope and validation limits

The release also changes focus, dismissal, id registration and keyboard handling in Accordion, Alert Dialog, Dialog, Drawer, Field, Fieldset, Menu, Popover, Preview Card, Number Field, OTP Field, Scroll Area, Tabs, Toast, Toolbar and Tooltip. These arrive through the dependency; copying them into wrappers would create competing behavior.

This is a source and API audit plus jsdom tests, not a claim that every browser behavior was reproduced. Manual checks should cover the searchable select's highlight with a pointer and the keyboard, its query reset on close, a password manager filling and saving a password while it is revealed, and the Drawer keyboard handling on iOS and Android.
