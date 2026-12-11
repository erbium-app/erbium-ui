import {
  SegmentedControl,
  SegmentedControlItem,
} from "@erbium/ui/components/segmented-control";
import { useState } from "react";

const sections = [
  { href: "#usage", label: "Usage" },
  { href: "#composition", label: "Composition" },
  { href: "#customizing", label: "Customizing" },
];

export default function SegmentedControlNavigationExample() {
  // A router would derive the current link from the location instead.
  const [current, setCurrent] = useState("#usage");

  return (
    <SegmentedControl aria-label="Page sections" render={<nav />}>
      {sections.map((section) => (
        <SegmentedControlItem
          key={section.href}
          render={
            <a
              href={section.href}
              aria-current={section.href === current ? "page" : undefined}
              onClick={() => {
                setCurrent(section.href);
              }}
            >
              {section.label}
            </a>
          }
        />
      ))}
    </SegmentedControl>
  );
}
