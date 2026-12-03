import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";

const sources = [
  {
    href: "https://docs.astro.build/en/install-and-setup/",
    title: "Install Astro",
  },
  {
    href: "https://www.npmjs.com/package/create-astro",
    title: "create-astro",
  },
  {
    href: "https://pnpm.io/settings#minimumreleaseage",
    title: "minimumReleaseAge",
  },
];

export default function TraceSourcesExample() {
  return (
    <Trace className="max-w-sm">
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <Icon name="globe" />
            </TraceIcon>
            <TraceTitle>Used {sources.length} sources</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            {sources.map((source) => (
              <Link
                key={source.href}
                to={source.href}
                target="_blank"
                rel="noreferrer"
              >
                <TraceLine>
                  <TraceIcon>
                    <Icon name="globe" />
                  </TraceIcon>
                  <TraceTitle>
                    {source.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </TraceTitle>
                  <TraceIcon>
                    <Icon
                      name="arrow-up-right-01"
                      className="rtl:-scale-x-100"
                    />
                  </TraceIcon>
                </TraceLine>
              </Link>
            ))}
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
