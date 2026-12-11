import { describe, expect, it } from "vite-plus/test";

import { withRelativeImports } from "./local-imports";

const file = "src/card/variants/overview.tsx";

describe(withRelativeImports, () => {
  it("rewrites aliases from the file that imports them", () => {
    expect(
      withRelativeImports(
        'import CardDemo from "#card/examples/card-demo.tsx";\nimport type { Meta } from "#types";',
        file
      )
    ).toBe(
      'import CardDemo from "../examples/card-demo";\nimport type { Meta } from "../../types";'
    );
  });

  it("keeps a path in the same folder relative", () => {
    expect(
      withRelativeImports('import x from "#card/variants/x.tsx";', file)
    ).toBe('import x from "./x";');
  });

  it("leaves links and packages alone", () => {
    const source =
      'import { Card } from "@erbium/ui/components/card";\n\n<a href="#usage" />;';

    expect(withRelativeImports(source, file)).toBe(source);
  });
});
