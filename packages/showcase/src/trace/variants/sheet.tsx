import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import { Icon } from "@erbium/ui/components/icon";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetPanel,
  SheetTitle,
  SheetTrigger,
} from "@erbium/ui/components/sheet";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";

const files = [
  "src/lib/docs.ts",
  "src/lib/components.ts",
  "vite.config.ts",
  "package.json",
];

export default function TraceSheetExample() {
  return (
    <Trace className="max-w-sm">
      <Sheet>
        <SheetTrigger>
          <TraceLine>
            <TraceIcon>
              <Icon name="folder-search" />
            </TraceIcon>
            <TraceTitle>Explored {files.length} files</TraceTitle>
            <TraceIcon>
              <RotatingChevron direction="inline-end" />
            </TraceIcon>
          </TraceLine>
        </SheetTrigger>
        <SheetPanel>
          <SheetHeader>
            <SheetTitle>Explored {files.length} files</SheetTitle>
            <SheetDescription>Files read for the reply.</SheetDescription>
          </SheetHeader>
          <SheetContent>
            <Trace>
              {files.map((file) => (
                <TraceLine key={file}>
                  <TraceIcon>
                    <Icon name="file-text" />
                  </TraceIcon>
                  <TraceTitle className="font-mono">{file}</TraceTitle>
                </TraceLine>
              ))}
            </Trace>
          </SheetContent>
        </SheetPanel>
      </Sheet>
    </Trace>
  );
}
