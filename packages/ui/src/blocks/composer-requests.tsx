import { useComposerRequest } from "@erbium-ui/react/composer";
import type { ComposerRequestOptions } from "@erbium-ui/react/composer";
import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { animateLayout } from "#lib/animate-layout";
import { cn } from "#lib/utils";

const animateSwap = animateLayout({ items: "swap" });

interface ComposerRequestsProps<
  Request extends { id: string },
> extends ComposerRequestOptions {
  /** What the agent waits for, in order, such as the chat's `interrupts`. */
  requests: readonly Request[];
  /** Draws a request, such as an `Approval` or a `Questionnaire`, without a surface of its own. */
  renderRequest: (request: Request) => ReactNode;
  /** The prompt: the input and its toolbar. */
  children: ReactNode;
}

/**
 * Shows a request in place of the prompt. Render it inside the frame, which keeps its surface while
 * the two cross over and its height eases from one to the other, all on one curve. The prompt stays
 * mounted, hidden, so the draft fades with it instead of vanishing and is drawn when it returns.
 */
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

  // The browser lets go of the focus in an inert element only later. A request looks for it as it
  // mounts, to take it when nothing else has it.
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
      ref={animateSwap}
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
          // Laid out as the frame lays out a prompt of its own.
          "flex flex-col items-center gap-tight",
          // The same time and curve as the swap. Only hiding waits for `display`: it returns at once.
          "transition-opacity duration-ui-slow ease-ui-drawer motion-reduce:transition-none",
          "data-hidden:absolute data-hidden:inset-x-0 data-hidden:top-0 data-hidden:hidden data-hidden:opacity-0 data-hidden:transition-conceal data-hidden:transition-discrete motion-reduce:data-hidden:transition-none",
          // Only on its return, never as the page loads.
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
