import {
  Chip,
  ChipIndicator,
  ChipLabel,
  ChipMedia,
  ChipRemove,
} from "@erbium/ui/components/chip";
import { Icon } from "@erbium/ui/components/icon";
import { useState } from "react";

export default function ChipOverviewExample() {
  const [tags, setTags] = useState(["TypeScript", "Design system components"]);

  return (
    <div className="flex flex-wrap items-center gap-related">
      <Chip size="lg">
        <ChipMedia>
          <Icon name="app-window" />
        </ChipMedia>
        <ChipLabel>Erbium UI roadmap</ChipLabel>
      </Chip>
      <Chip radius="pill" variant="tag-green">
        <ChipIndicator aria-hidden />
        <ChipLabel>Connected</ChipLabel>
      </Chip>
      {tags.map((tag) => (
        <Chip key={tag} variant="tag-blue" size="sm">
          <ChipLabel>{tag}</ChipLabel>
          <ChipRemove
            visibility={tag === "TypeScript" ? "always" : "hover"}
            aria-label={`Remove ${tag}`}
            onClick={() => {
              setTags(tags.filter((value) => value !== tag));
            }}
          />
        </Chip>
      ))}
    </div>
  );
}
