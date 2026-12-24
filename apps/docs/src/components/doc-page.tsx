import { CodeBlock } from "@erbium/ui/blocks/code-block";
import { CopyButton } from "@erbium/ui/blocks/copy-button";
import { buttonVariants } from "@erbium/ui/classes/button";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import { Separator } from "@erbium/ui/components/separator";
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRoot,
  useEntriesSource,
} from "@erbium/ui/components/table-of-contents";
import type { TableOfContentsEntry } from "@erbium/ui/components/table-of-contents";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@erbium/ui/components/tooltip";
import { Fragment } from "react";

import {
  counterpartOf,
  isNativeRoute,
  nativePages,
  pages,
} from "@/content/catalog";
import type { DocPage } from "@/content/types";

import { Installation, installationId } from "./installation";
import { CopyPageButton, Prose } from "./markdown";
import { Showcase } from "./showcase";
import { ShowcaseGallery } from "./showcase-gallery";

export const DocPageView = ({ page }: { page: DocPage }) => {
  // The overview leads the page, above the prose; the other showcases follow it. This is also the
  // order full screen steps through.
  const lead =
    page.variants.find((variant) => variant.exportName === "Overview") ??
    page.variants.at(0);

  const showcases =
    lead === undefined
      ? []
      : [lead, ...page.variants.filter((variant) => variant !== lead)];

  const headings: TableOfContentsEntry[] = [
    ...showcases
      .slice(0, 1)
      .map((variant) => ({ id: variant.anchor, title: variant.title })),
    ...(page.installation
      ? [{ id: installationId, title: "Installation" }]
      : []),
    ...page.headings,
    ...page.colorSources.map((item) => ({ id: item.id, title: item.title })),
    ...showcases
      .slice(1)
      .map((variant) => ({ id: variant.anchor, title: variant.title })),
  ];

  const source = useEntriesSource(headings);

  const isNative = isNativeRoute(page.path);
  const counterpart = counterpartOf(page.path);
  const platformPages = isNative ? nativePages : pages;

  const neighbors = page.name
    ? platformPages.filter((item) => item.section === page.section)
    : platformPages;

  const index = neighbors.findIndex((item) => item.href === page.path);

  const previousPage = index > 0 ? neighbors.at(index - 1) : undefined;
  const nextPage = index === -1 ? undefined : neighbors.at(index + 1);

  return (
    // Keyed by page, so showcase state and the full-screen gallery start over on navigation.
    <ShowcaseGallery key={page.path} path={page.path} variants={showcases}>
      <article
        id="main-content"
        tabIndex={-1}
        className="docs-page outline-none"
      >
        <div className="docs-page-body">
          <div className="docs-page-inner">
            <div className="grow *:last:mb-0">
              <header className="mb-4">
                <div className="flex items-center justify-between gap-group">
                  <h1 className="min-w-0 text-display wrap-anywhere text-foreground">
                    {page.title}
                  </h1>
                  <div className="flex shrink-0 gap-(--docs-tight-gap)">
                    {previousPage !== undefined && (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              to={previousPage.href}
                              size="icon-sm"
                              variant="outline"
                              aria-label={`Previous: ${previousPage.title}`}
                            />
                          }
                        >
                          <Icon
                            name="chevron-left"
                            className="rtl:rotate-180"
                          />
                        </TooltipTrigger>
                        <TooltipContent>{previousPage.title}</TooltipContent>
                      </Tooltip>
                    )}
                    {nextPage !== undefined && (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              to={nextPage.href}
                              size="icon-sm"
                              variant="outline"
                              aria-label={`Next: ${nextPage.title}`}
                            />
                          }
                        >
                          <Icon
                            name="chevron-right"
                            className="rtl:rotate-180"
                          />
                        </TooltipTrigger>
                        <TooltipContent>{nextPage.title}</TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </div>
                <p className="mt-(--docs-description-gap) max-w-2xl text-body text-muted-foreground">
                  {page.description}
                </p>
                <div className="mt-(--docs-page-action-gap) flex flex-wrap gap-related">
                  {page.sourceUrl !== undefined && page.sourceUrl !== "" && (
                    <Button href={page.sourceUrl} size="xs" variant="outline">
                      View source <Icon name="arrow-up-right-01" />
                    </Button>
                  )}
                  <CopyPageButton key={page.path} path={page.path} />
                  {counterpart !== undefined && (
                    <Button to={counterpart} size="xs" variant="outline">
                      {isNative ? "For the web" : "For React Native"}
                    </Button>
                  )}
                </div>
                <Separator
                  className="mt-6"
                  variant="full"
                  role="presentation"
                />
              </header>
              {showcases.map((variant, order) => (
                <Fragment key={variant.anchor}>
                  <Showcase
                    path={page.path}
                    variant={variant}
                    sources={page.exampleSources}
                    separator={order > 0}
                  />
                  {order === 0 && (
                    <>
                      <Installation installation={page.installation} />
                      <Prose tree={page.tree} />
                    </>
                  )}
                </Fragment>
              ))}
              {showcases.length === 0 && (
                <>
                  <Installation installation={page.installation} />
                  <Prose tree={page.tree} />
                </>
              )}
              {page.colorSources.map((item) => (
                <section key={item.title} id={item.id}>
                  <h2 className="text-title">{item.title}</h2>
                  <CodeBlock
                    wrap
                    code={item.source}
                    language="css"
                    title={`${item.id}.css`}
                    className="my-4"
                  />
                  {item.colors.length > 0 && (
                    <div className="@container my-6">
                      <ul
                        aria-label={`${item.title} swatches`}
                        className="grid gap-x-section gap-y-related @min-[44rem]:grid-cols-2"
                      >
                        {item.colors.map((color) => (
                          <li
                            key={color}
                            className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-group"
                          >
                            <span
                              className="image-hairline size-8 rounded-md"
                              style={{ backgroundColor: color }}
                              aria-hidden="true"
                            />
                            <code className="text-metadata wrap-anywhere">
                              <bdi dir="ltr">{color}</bdi>
                            </code>
                            <CopyButton
                              aria-label={`Copy ${color}`}
                              size="icon-xs"
                              value={color}
                              variant="embedded"
                            />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              ))}
              {page.reference && (
                <section className="mt-8">
                  <h2
                    id="component-reference-title"
                    className="text-title font-semibold"
                  >
                    {page.reference.title}
                  </h2>
                  <p className="mt-3 text-body">{page.reference.description}</p>
                  <div className="docs-toolbar">
                    {page.reference.links.map((link) => (
                      <Link
                        key={link.href}
                        to={link.href}
                        className="text-caption inline-link"
                      >
                        {link.title} ↗
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
            <nav
              aria-label="Adjacent documentation pages"
              className="mt-12 grid grid-cols-2 gap-group carve-top pt-6"
            >
              {previousPage === undefined ? (
                <span />
              ) : (
                <Link
                  to={previousPage.href}
                  className={`${buttonVariants({ variant: "outline" })} h-auto min-w-0 flex-col items-start gap-tight px-4 py-(--docs-pagination-block) text-control whitespace-normal`}
                >
                  <span className="flex items-center gap-related text-metadata text-muted-foreground">
                    <Icon name="chevron-left" className="rtl:rotate-180" />
                    Previous
                  </span>
                  <strong>{previousPage.title}</strong>
                </Link>
              )}
              {nextPage !== undefined && (
                <Link
                  to={nextPage.href}
                  className={`${buttonVariants({ variant: "outline" })} h-auto min-w-0 flex-col items-end gap-tight px-4 py-(--docs-pagination-block) text-end text-control whitespace-normal`}
                >
                  <span className="flex items-center gap-related text-metadata text-muted-foreground">
                    Next
                    <Icon name="chevron-right" className="rtl:rotate-180" />
                  </span>
                  <strong>{nextPage.title}</strong>
                </Link>
              )}
            </nav>
          </div>
          {headings.length > 0 && (
            <aside className="docs-toc">
              <TableOfContentsRoot source={source}>
                <TableOfContents aria-label="Table of contents">
                  <TableOfContentsList className="gap-0">
                    {(entry) => (
                      <TableOfContentsItem key={entry.id} entry={entry}>
                        <TableOfContentsLink className="px-0" />
                      </TableOfContentsItem>
                    )}
                  </TableOfContentsList>
                </TableOfContents>
              </TableOfContentsRoot>
            </aside>
          )}
        </div>
      </article>
    </ShowcaseGallery>
  );
};
