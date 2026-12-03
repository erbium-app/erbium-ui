import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";

export default function TraceLinkExample() {
  return (
    <Trace className="max-w-sm">
      <Link to="." hash="trace-link">
        <TraceLine>
          <TraceIcon>
            <Icon name="file-text" />
          </TraceIcon>
          <TraceTitle>Read src/lib/docs.ts</TraceTitle>
          <TraceIcon>
            <RotatingChevron direction="inline-end" />
          </TraceIcon>
        </TraceLine>
      </Link>
      <Link
        to="https://docs.astro.build/en/install-and-setup/"
        target="_blank"
        rel="noreferrer"
      >
        <TraceLine>
          <TraceIcon>
            <Icon name="globe" />
          </TraceIcon>
          <TraceTitle>
            Install Astro
            <span className="sr-only"> (opens in a new tab)</span>
          </TraceTitle>
          <TraceIcon>
            <Icon name="arrow-up-right-01" className="rtl:-scale-x-100" />
          </TraceIcon>
        </TraceLine>
      </Link>
    </Trace>
  );
}
