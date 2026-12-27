# @erbium-ui/react-native

Unstyled, accessible React Native primitives in the style of [Base UI](https://base-ui.com). They hold open and selected state, gestures, positions, the back button, focus and what screen readers hear. You render the parts and give them your own design.

Erbium UI's [styled React Native components](https://ui.erbium.app/docs/native) are built on these primitives. Use this package directly when you want the behavior with your own design.

## Install

```sh
npm install @erbium-ui/react-native
```

It needs React 19.2 and React Native 0.81, or later, and has no native code of its own. It does not need Expo, a styling library or `@erbium-ui/react`.

Overlays such as dialogs, menus and toasts need one [`PortalProvider`](https://ui.erbium.app/docs/native/primitives/portal) at the root of the app. The other primitives work without setup.

## Use

Import each primitive from its own path:

```tsx
import { Checkbox } from "@erbium-ui/react-native/checkbox";

<Checkbox.Root
  aria-label="Accept the terms"
  className={({ checked }) => (checked ? "bg-black" : "bg-white")}
  defaultChecked
>
  <Checkbox.Indicator />
</Checkbox.Root>;
```

- **State:** `className` and `style` can be functions of the part's state. State is also set as `data-*` attributes, which [Uniwind](https://uniwind.dev) reads with classes such as `data-checked:bg-primary`.
- **Another element:** `render` replaces the element of a part and merges the props.
- **Control:** pass `value`, `checked` or `open` to hold the state yourself, or the `default…` prop to leave it to the primitive. The change handler gets the new value and `details`, with the `reason` and `details.cancel()`.

## Entry points

| Import from `@erbium-ui/react-native/` | What it is |
| --- | --- |
| [`accordion`](https://ui.erbium.app/docs/native/primitives/accordion) | Sections that open and close under their headers. |
| [`alert-dialog`](https://ui.erbium.app/docs/native/primitives/alert-dialog) | A modal window that waits for an answer. |
| [`autocomplete`](https://ui.erbium.app/docs/native/primitives/autocomplete) | Text with suggestions, for a surface of your choice. |
| [`avatar`](https://ui.erbium.app/docs/native/primitives/avatar) | An image with something to show until it loads. |
| [`button`](https://ui.erbium.app/docs/native/primitives/button) | A pressable with a button’s role and disabled state. |
| [`calendar`](https://ui.erbium.app/docs/native/primitives/calendar) | The days, months and value of a calendar, in the calendar system of a locale. |
| [`cascader`](https://ui.erbium.app/docs/native/primitives/cascader) | The value, levels and search of a tree of options, for a surface of your choice. |
| [`checkbox`](https://ui.erbium.app/docs/native/primitives/checkbox) | A control that is on, off or in between. |
| [`collapsible`](https://ui.erbium.app/docs/native/primitives/collapsible) | Content that a trigger shows and hides. |
| [`combobox`](https://ui.erbium.app/docs/native/primitives/combobox) | The value, search and options of a picker, for a surface of your choice. |
| [`context-menu`](https://ui.erbium.app/docs/native/primitives/context-menu) | A menu that opens at the finger on a long press. |
| [`dialog`](https://ui.erbium.app/docs/native/primitives/dialog) | A modal window over the app. |
| [`direction`](https://ui.erbium.app/docs/native/primitives/direction) | The reading direction for the primitives below. |
| [`drawer`](https://ui.erbium.app/docs/native/primitives/drawer) | The state of a panel that is swiped away, for a sheet of your choice. |
| [`editable`](https://ui.erbium.app/docs/native/primitives/editable) | A value, its draft and the switch between them. |
| [`field`](https://ui.erbium.app/docs/native/primitives/field) | Joins a control to its label, description and error. |
| [`input`](https://ui.erbium.app/docs/native/primitives/input) | A text field that knows the field around it. |
| [`menu`](https://ui.erbium.app/docs/native/primitives/menu) | A list of actions opened from a button. |
| [`meter`](https://ui.erbium.app/docs/native/primitives/meter) | An amount within a known range. |
| [`number-field`](https://ui.erbium.app/docs/native/primitives/number-field) | A number, typed or changed in steps. |
| [`otp-field`](https://ui.erbium.app/docs/native/primitives/otp-field) | A one-time code in slots. |
| [`pagination`](https://ui.erbium.app/docs/native/primitives/pagination) | The current page and its neighbours. |
| [`password-field`](https://ui.erbium.app/docs/native/primitives/password-field) | A password with a button that shows it. |
| [`popover`](https://ui.erbium.app/docs/native/primitives/popover) | A popup beside what opened it. |
| [`portal`](https://ui.erbium.app/docs/native/primitives/portal) | The layer at the root of the app that overlays render in. |
| [`progress`](https://ui.erbium.app/docs/native/primitives/progress) | How far a task has come. |
| [`qr-code`](https://ui.erbium.app/docs/native/primitives/qr-code) | A QR code as paths to draw. |
| [`questionnaire`](https://ui.erbium.app/docs/native/primitives/questionnaire) | Questions, answers and the flow between them. |
| [`radio-group`](https://ui.erbium.app/docs/native/primitives/radio-group) | One choice among several. |
| [`relative-time`](https://ui.erbium.app/docs/native/primitives/relative-time) | A live description of how far a moment is from now. |
| [`segmented-control`](https://ui.erbium.app/docs/native/primitives/segmented-control) | Options side by side, with a mark that follows the active one. |
| [`select`](https://ui.erbium.app/docs/native/primitives/select) | One choice, or several, from a list that opens. |
| [`separator`](https://ui.erbium.app/docs/native/primitives/separator) | A line between things. |
| [`slider`](https://ui.erbium.app/docs/native/primitives/slider) | A number, or a range, picked by dragging. |
| [`stepper`](https://ui.erbium.app/docs/native/primitives/stepper) | Steps, checks and navigation for a flow. |
| [`session`](https://ui.erbium.app/docs/native/primitives/session) | Import `SessionView`, `SessionItem`, `Capabilities` and `ComposerAction` as types |
| [`trace`](https://ui.erbium.app/docs/native/primitives/trace) | Show the status of each session item. |
| [`composer`](https://ui.erbium.app/docs/native/primitives/composer) | Pass `view`, `capabilities` and `onAction` to `useSessionComposer` |
| [`streaming-response`](https://ui.erbium.app/docs/native/primitives/streaming-response) | OpenCode session contracts, status checks and the event reducer. |
| [`switch`](https://ui.erbium.app/docs/native/primitives/switch) | A setting that is on or off. |
| [`table`](https://ui.erbium.app/docs/native/primitives/table) | Roles for rows and columns of data. |
| [`tabs`](https://ui.erbium.app/docs/native/primitives/tabs) | Panels that share one place, one at a time. |
| [`tag-creation`](https://ui.erbium.app/docs/native/primitives/tag-creation) | Turns typed and pasted text into tags. |
| [`toast`](https://ui.erbium.app/docs/native/primitives/toast) | Short messages above everything else. |
| [`toggle`](https://ui.erbium.app/docs/native/primitives/toggle) | A button that stays on or off. |
| [`toggle-group`](https://ui.erbium.app/docs/native/primitives/toggle-group) | Toggles that share one value. |
| [`toolbar`](https://ui.erbium.app/docs/native/primitives/toolbar) | A named group of actions. |
| [`tooltip`](https://ui.erbium.app/docs/native/primitives/tooltip) | A label that shows on a long press. |

See the [documentation](https://ui.erbium.app/docs/native/primitives) for anatomy and props.

## License

MIT. See `NOTICE.md` for the work it builds on.
