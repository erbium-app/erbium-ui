import type * as React from "react";

import Conversation from "@/showcases/conversation";
import Settings from "@/showcases/settings";

/** A whole screen built from several components. */
interface Showcase {
  Component: React.ComponentType;
  /** The folders in `src/examples` of the components it is made of. */
  components: readonly string[];
  description: string;
  id: string;
  title: string;
}

/* To add one, write its screen in `src/showcases` and list it here. */
const showcases: readonly Showcase[] = [
  {
    Component: Conversation,
    components: ["message", "bubble", "avatar", "input-group", "spinner"],
    description: "Send a message and wait for the reply.",
    id: "conversation",
    title: "Conversation",
  },
  {
    Component: Settings,
    components: ["item", "switch", "select", "alert-dialog", "toast"],
    description: "An account, its preferences and a way out.",
    id: "settings",
    title: "Settings",
  },
];

export { showcases };

export type { Showcase };
