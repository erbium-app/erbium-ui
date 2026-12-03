import { ShowcaseProviders } from "@erbium/showcase/preview";
import { CardMedia } from "@erbium/ui/components/card";
import { Spinner } from "@erbium/ui/components/spinner";
import { CatchBoundary } from "@tanstack/react-router";
import { Suspense, use } from "react";

import { getDocPage } from "@/content/pages";
import { createRequestCache } from "@/content/request-cache";

import { examplesRequest } from "./preview-resources";

const leadShowcaseRequest = createRequestCache(async (path) => {
  const page = await getDocPage(path);

  const variant =
    page?.variants.find((example) => example.exportName === "Overview") ??
    page?.variants.at(0);

  if (!variant) {
    return null;
  }

  const examples = await examplesRequest(path);
  const key = `${variant.name}/${variant.slug}`;

  return Object.hasOwn(examples, key)
    ? { Example: examples[key], args: variant.args }
    : null;
});

const ShowcaseThumbnail = ({ path }: { path: string }) => {
  const showcase = use(leadShowcaseRequest(path));

  if (!showcase) {
    return null;
  }

  const { Example, args } = showcase;

  return (
    <div
      inert
      className="grid size-full min-w-0 place-items-center overflow-hidden"
    >
      <ShowcaseProviders>
        <div className="relative isolate flex w-full min-w-0 [zoom:0.65] items-center justify-center p-2">
          <Example {...args} />
        </div>
      </ShowcaseProviders>
    </div>
  );
};

export const SidebarShowcase = ({ path }: { path: string }) => (
  <CardMedia className="-mx-(--panel-padding-compact) -mt-(--panel-padding-compact) grid h-36 min-w-0 place-items-center border-b border-(--image-hairline) bg-card after:content-none">
    <CatchBoundary getResetKey={() => path} errorComponent={() => null}>
      <Suspense fallback={<Spinner size="sm" aria-label="Loading showcase" />}>
        <ShowcaseThumbnail path={path} />
      </Suspense>
    </CatchBoundary>
  </CardMedia>
);
