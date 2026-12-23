import { useComposerRequest } from "@erbium-ui/react/composer";
import type { ComposerRequestOptions } from "@erbium-ui/react/composer";
import type { ReactNode } from "react";

import { animateItems } from "#lib/animate-layout";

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
 * the two cross over and its height eases from one to the other.
 */
const ComposerRequests = <Request extends { id: string }>({
  requests,
  renderRequest,
  children,
  idle,
}: ComposerRequestsProps<Request>) => {
  const request = useComposerRequest(requests, { idle });

  return (
    <div ref={animateItems} data-slot="composer-requests" className="w-full">
      {request ? (
        <div
          key={`request-${request.id}`}
          data-slot="composer-request"
          className="p-panel-sm"
        >
          {renderRequest(request)}
        </div>
      ) : (
        <div
          key="prompt"
          data-slot="composer-prompt"
          // Laid out as the frame lays out a prompt of its own.
          className="flex flex-col items-center gap-tight"
        >
          {children}
        </div>
      )}
    </div>
  );
};

export { ComposerRequests };

export type { ComposerRequestsProps };
