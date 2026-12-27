import { Trace, TraceItem } from "@erbium/ui-native/components/trace";

const Example = () => (
  <Trace>
    <TraceItem
      row={{
        attemptId: "a",
        itemId: "build",
        kind: "Tool",
        status: "completed",
        item: {
          _tag: "Tool",
          id: "build",
          status: "completed",
          name: "Build website",
          text: "Built 46 pages",
        },
      }}
    />
    <TraceItem
      row={{
        attemptId: "a",
        itemId: "tests",
        kind: "Tool",
        status: "streaming",
        preview: {
          _tag: "Preview",
          itemId: "tests",
          revision: 1,
          text: "Running tests",
        },
      }}
    />
  </Trace>
);

export default Example;
