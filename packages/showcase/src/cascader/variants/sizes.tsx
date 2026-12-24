import {
  Cascader,
  CascaderContent,
  CascaderList,
  CascaderTrigger,
  CascaderValue,
} from "@erbium/ui/components/cascader";

import { regions } from "#cascader/examples/cascader-data";

const sizes = [
  { label: "Small", size: "sm" },
  { label: "Default", size: "default" },
] as const;

export default function CascaderSizesExample() {
  return (
    <div className="flex flex-wrap items-start gap-related">
      {sizes.map(({ label, size }) => (
        <Cascader key={size} items={regions}>
          <CascaderTrigger
            aria-label={`${label} city`}
            className="w-64"
            size={size}
          >
            <CascaderValue placeholder={label} />
          </CascaderTrigger>
          <CascaderContent>
            <CascaderList />
          </CascaderContent>
        </Cascader>
      ))}
    </div>
  );
}
