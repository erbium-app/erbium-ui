import { settledReply } from "@erbium/showcase/scripted-session";
import { StreamingResponse } from "@erbium/ui-native/components/streaming-response";

const text = `### Before you deploy

- [x] Run the tests
- [ ] Raise the \`version\`

| Region | Latency | Status |
| --- | ---: | --- |
| Frankfurt | 18 ms | Ready |
| Singapore | 164 ms | Ready |

\`\`\`sh
bun run deploy --region frankfurt
\`\`\`

> [!WARNING]
> A deploy cannot be undone.`;

const Example = () => <StreamingResponse {...settledReply(text)} />;

export default Example;
