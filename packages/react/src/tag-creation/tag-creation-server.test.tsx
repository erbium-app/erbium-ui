// @vitest-environment node
import { Combobox } from "@base-ui/react/combobox";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { useTagCreation } from "./index";

const Tags = () => {
  const tags = useTagCreation({ defaultValue: ["react", "vue"] });

  return (
    <Combobox.Root multiple {...tags.rootProps}>
      <Combobox.Chips>
        {tags.value.map((tag) => (
          <Combobox.Chip key={tag}>{tag}</Combobox.Chip>
        ))}
        <Combobox.Input aria-label="Tags" {...tags.inputProps} />
      </Combobox.Chips>
    </Combobox.Root>
  );
};

describe("useTagCreation on the server", () => {
  it("renders the initial tags with an empty input", () => {
    const html = renderToString(<Tags />);

    expect(html).toContain(">react</div>");
    expect(html).toContain(">vue</div>");
    expect(html).toContain('value=""');
  });
});
