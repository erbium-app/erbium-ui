import { CodeBlock } from "@erbium/ui-native/components/code-block";

const code = `const total = items
  .map((item) => item.price * item.count)
  .reduce((sum, price) => sum + price, 0);`;

const Example = () => <CodeBlock code={code} title="total.ts" />;

export default Example;
