import { traceText } from "@erbium/core/session";
import type { SessionItem } from "@erbium/core/session";

import { Part } from "#internal/part";
import type { ViewPartProps, TextPartProps } from "#internal/part";

type TraceRootProps = ViewPartProps;

interface TraceItemProps extends TextPartProps {
  row: SessionItem;
}

const Root = (props: TraceRootProps) => (
  <Part as="view" props={props} state={{}} />
);

const Item = ({ row, ...props }: TraceItemProps) => (
  <Part
    as="text"
    props={props}
    state={{ status: row.status }}
    own={{ children: [traceText(row), " · ", row.status] }}
  />
);

const Trace = { Root, Item };

export { Trace };

export type { TraceRootProps, TraceItemProps };
