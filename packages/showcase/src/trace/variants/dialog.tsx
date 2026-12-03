import {
  Trace,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "@erbium/ui/components/dialog";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";

const results = [
  {
    title: "Caching build outputs",
    url: "https://nextjs.org/docs/app/guides/caching",
  },
  {
    title: "Image optimization",
    url: "https://nextjs.org/docs/app/api-reference/components/image",
  },
  { title: "Deploy hooks", url: "https://vercel.com/docs/deploy-hooks" },
];

export default function TraceDialogExample() {
  return (
    <Trace className="max-w-sm">
      <Dialog>
        <DialogTrigger>
          <TraceLine>
            <TraceIcon>
              <Icon name="globe" />
            </TraceIcon>
            <TraceTitle>Searched the web for cache keys</TraceTitle>
            <TraceIcon>
              <RotatingChevron direction="inline-end" />
            </TraceIcon>
          </TraceLine>
        </DialogTrigger>
        <DialogPanel>
          <DialogHeader>
            <DialogTitle>Searched the web for cache keys</DialogTitle>
            <DialogDescription>
              Three results were used in the reply.
            </DialogDescription>
          </DialogHeader>
          <DialogContent>
            <Trace>
              {results.map((result) => (
                <Link
                  key={result.url}
                  to={result.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <TraceLine>
                    <TraceIcon>
                      <Icon name="globe" />
                    </TraceIcon>
                    <TraceTitle>
                      {result.title}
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
          </DialogContent>
        </DialogPanel>
      </Dialog>
    </Trace>
  );
}
