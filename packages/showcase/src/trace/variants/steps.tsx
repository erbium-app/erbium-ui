import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import { Badge } from "@erbium/ui/components/badge";
import { Link } from "@erbium/ui/components/link";
import { Matrix } from "@erbium/ui/components/matrix";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";

export default function TraceStepsExample() {
  return (
    <Trace className="max-w-sm">
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine status="streaming">
            <TraceTitle>Looking into the slow deploy</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent keepMounted>
          <Trace>
            <TraceCollapsible>
              <TraceCollapsibleTrigger>
                <TraceLine>
                  <TraceTitle>Searched for the build log</TraceTitle>
                </TraceLine>
              </TraceCollapsibleTrigger>
              <TraceCollapsibleContent className="flex flex-wrap gap-tight">
                <Badge variant="secondary">vercel.com</Badge>
                <Badge variant="secondary">github.com</Badge>
              </TraceCollapsibleContent>
            </TraceCollapsible>
            <Link to="." hash="usage">
              <TraceLine>
                <TraceTitle>Read the last twelve deploys</TraceTitle>
                <TraceIcon>
                  <RotatingChevron direction="inline-end" />
                </TraceIcon>
              </TraceLine>
            </Link>
            <TraceLine status="streaming">
              <TraceIcon>
                <Matrix status="streaming" />
              </TraceIcon>
              <TraceTitle>Searching for the cache key</TraceTitle>
            </TraceLine>
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
