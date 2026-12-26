import { useComposerRequest } from "@erbium-ui/react/composer";
import type { ComposerRequestOptions } from "@erbium-ui/react/composer";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { swapItems } from "#lib/animate-items";
import { cn } from "#lib/utils";

interface ComposerRequestsProps<
  Request extends { id: string },
> extends ComposerRequestOptions {
  requests: readonly Request[];
  renderRequest: (request: Request) => ReactNode;
  children: ReactNode;
}

const ComposerRequests = <Request extends { id: string }>({
  requests,
  renderRequest,
  children,
  idle,
}: ComposerRequestsProps<Request>) => {
  const request = useComposerRequest(requests, { idle });
  const asking = request !== null;
  const prompt = useRef<HTMLDivElement>(null);
  const [asked, setAsked] = useState(asking);

  if (asking && !asked) {
    setAsked(true);
  }

  useLayoutEffect(() => {
    const { activeElement } = document;

    if (
      asking &&
      activeElement instanceof HTMLElement &&
      prompt.current?.contains(activeElement) === true
    ) {
      // oxlint-disable-next-line github/no-blur -- the prompt is inert now, and the request decides whether to take the focus.
      activeElement.blur();
    }
  }, [asking]);

  return (
    <div
      ref={swapItems}
      data-slot="composer-requests"
      className="relative w-full"
    >
      <div
        ref={prompt}
        data-slot="composer-prompt"
        data-hidden={asking ? "" : undefined}
        aria-hidden={asking || undefined}
        inert={asking}
        className={cn(
          "flex flex-col items-center gap-tight",
          "transition-opacity duration-ui-slow ease-ui-drawer motion-reduce:transition-none",
          "data-hidden:absolute data-hidden:inset-x-0 data-hidden:top-0 data-hidden:hidden data-hidden:opacity-0 data-hidden:transition-conceal data-hidden:transition-discrete motion-reduce:data-hidden:transition-none",
          asked && "starting:opacity-0"
        )}
      >
        {children}
      </div>
      {request && (
        <div
          key={request.id}
          data-slot="composer-request"
          className="p-panel-sm"
        >
          {renderRequest(request)}
        </div>
      )}
    </div>
  );
};

export { ComposerRequests };

export type { ComposerRequestsProps };
