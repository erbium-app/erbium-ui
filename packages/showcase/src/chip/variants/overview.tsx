import {
  Chip,
  ChipLabel,
  ChipMedia,
  ChipRemove,
} from "@erbium/ui/components/chip";
import { Icon } from "@erbium/ui/components/icon";
import { useState } from "react";

const initialFiles = [
  { name: "Roadmap.pdf", icon: "file-01" },
  { name: "Project avatar test.png", icon: "image-01" },
  { name: "Status menu.tsx", icon: "code" },
] as const;

export default function ChipOverviewExample() {
  const [files, setFiles] =
    useState<readonly (typeof initialFiles)[number][]>(initialFiles);

  return (
    <div className="flex flex-wrap items-center gap-related">
      {files.map((file) => (
        <Chip key={file.name}>
          <ChipMedia>
            <Icon name={file.icon} />
          </ChipMedia>
          <ChipLabel>{file.name}</ChipLabel>
          <ChipRemove
            visibility="hover"
            aria-label={`Remove ${file.name}`}
            onClick={() => {
              setFiles(files.filter((item) => item !== file));
            }}
          />
        </Chip>
      ))}
    </div>
  );
}
