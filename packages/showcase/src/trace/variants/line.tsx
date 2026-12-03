import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import { Icon } from "@erbium/ui/components/icon";

export default function TraceLineExample() {
  return (
    <Trace className="max-w-sm">
      <TraceLine>
        <TraceIcon>
          <Icon name="git-branch" />
        </TraceIcon>
        <TraceTitle>Created branch fix/frozen-lockfile</TraceTitle>
      </TraceLine>
    </Trace>
  );
}
