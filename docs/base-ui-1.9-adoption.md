# Base UI 1.9 adoption audit

Compared the installed `@base-ui/react@1.9.0` with the local source at `/Volumes/AlirezaDev/Codes/Packages/base-ui` and its [release notes](https://base-ui.com/react/overview/releases/v1-9-0).

| Area | Existing adoption | Remaining work addressed |
| --- | --- | --- |
| Menu filtering (preview) | Dropdown Menu, Context Menu, and Menubar opt into FilterProvider with `searchable`; each searchable submenu gets its own provider. Search, Clear, List, Empty, item labels, and filter sections are already composed. | No duplicate filtering implementation needed. |
| Select, Combobox, Menu performance | Wrappers render upstream roots, collections, items, and indicators; 1.9 store subscriptions and registration improvements apply automatically. | No local replacement of upstream stores needed. Large-list performance has not been benchmarked here. |
| Drawer gestures | Root, Popup, Viewport, Backdrop, and Provider use Base UI. The SearchAndControls showcase already reserves slider gestures with `data-base-ui-swipe-ignore="x"`. | Velocity, keyboard, SVG scrolling, and provider cleanup fixes arrive through 1.9. Real-device validation remains necessary. |
| Async Autocomplete and Combobox | Both have delayed-result examples and `autoHighlight`; root callbacks forward upstream event details. Autocomplete already exposes Status. | Added ComboboxStatus and used it for loading announcements separately from Empty. Keep Status mounted and change its children. |
| Popup lifetime | Select, Autocomplete, and Combobox documentation already explains `preventUnmountOnClose()`; no legacy actionsRef retention handlers were found in UI or showcase sources. | Normal upstream unmount behavior is preserved. |
| Readonly selections | Select and Combobox roots retain upstream generic APIs; docs describe readonly values and Select has a showcase. | No narrowed replacement value types needed. |
| Accessibility and focus | Wrappers retain primitive handlers. Scroll Area does not force a presentational viewport role. Native label, chip focus, typeahead, Strict Mode registration, slider cancellation, and overlay focus fixes are upstream. | Exported the existing ComboboxClear wrapper for independent composition. |

## Scope and validation limits

The release also fixes Accordion, Collapsible, Dialog, Alert Dialog, Checkbox, Field, Number Field, OTP Field, Popover, Preview Card, Radio Group, Slider, Switch, Tabs, Toast, and Tooltip internals. These fixes are supplied by the installed dependency; copying them into styled wrappers would create competing behavior. New CssVariables and DataAttributes types are available directly from Base UI when custom styling needs them.

This is a source and API audit, not a claim that every browser regression has been reproduced. Manual checks should cover keyboard filtering and submenu navigation, async result highlighting, rapid query changes, chip-to-input focus, nested overlays, and touch drawers on 120 Hz devices with virtual keyboards. Screen-reader checks should verify loading announcements without announcing an empty-result message during loading.
