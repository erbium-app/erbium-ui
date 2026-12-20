import {
  Chip,
  ChipLabel,
  ChipMedia,
  ChipRemove,
  ChipTrigger,
} from "@erbium/ui/components/chip";
import { Icon } from "@erbium/ui/components/icon";
import { useRef, useState } from "react";

const initialPages = [
  { id: "roadmap", title: "Erbium UI roadmap", icon: "app-window" },
  {
    id: "menu",
    title: "Moving status menu to the project settings",
    icon: "code",
  },
  { id: "avatar", title: "Project avatar test", icon: "image-01" },
] as const;

type Page = (typeof initialPages)[number];

export default function ChipPagesExample() {
  const [pages, setPages] = useState<readonly Page[]>(initialPages);
  const [current, setCurrent] = useState<Page>(initialPages[1]);
  const strip = useRef<HTMLElement>(null);

  const close = (page: Page) => {
    const index = pages.indexOf(page);
    const next = pages.at(index + 1) ?? pages.at(index - 1);

    if (!next) {
      return;
    }

    const target = page === current ? next : current;
    strip.current
      ?.querySelector<HTMLButtonElement>(`[data-page="${target.id}"]`)
      ?.focus();
    setCurrent(target);
    setPages(pages.filter((item) => item !== page));
  };

  return (
    <div className="w-full max-w-2xl min-w-0">
      <nav
        ref={strip}
        aria-label="Open pages"
        className="flex items-center gap-tight overflow-x-auto p-1"
      >
        {pages.map((page) => (
          <Chip
            key={page.id}
            variant={page === current ? "outline" : "subtle"}
            revealed={page === current}
            className="max-w-56 min-w-24 flex-1 gap-0"
          >
            <ChipTrigger
              data-page={page.id}
              aria-current={page === current ? "page" : undefined}
              onClick={() => {
                setCurrent(page);
              }}
            >
              <ChipMedia>
                <Icon name={page.icon} />
              </ChipMedia>
              <ChipLabel>{page.title}</ChipLabel>
            </ChipTrigger>
            {pages.length > 1 && (
              <ChipRemove
                visibility="hover"
                label="Close"
                aria-label={`Close ${page.title}`}
                onClick={() => {
                  close(page);
                }}
              />
            )}
          </Chip>
        ))}
      </nav>
      <div className="border-t p-panel text-subtitle">{current.title}</div>
    </div>
  );
}
