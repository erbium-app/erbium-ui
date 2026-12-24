import { ownIcons } from "@erbium-ui/icons/own";

import { nativeIcons as erbiumIcons } from "./generated/native.js";

/** Every icon the app can draw. The app's own icons replace Erbium's of the same name. */
export const nativeIcons = { ...erbiumIcons, ...ownIcons };
