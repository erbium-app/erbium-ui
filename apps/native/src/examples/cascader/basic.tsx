import {
  Cascader,
  CascaderContent,
  CascaderEmpty,
  CascaderList,
  CascaderSearch,
  CascaderTrigger,
  CascaderValue,
} from "@erbium/ui-native/components/cascader";
import type { CascaderNode } from "@erbium/ui-native/components/cascader";

const places: CascaderNode[] = [
  {
    children: [
      {
        children: [
          { label: "Kyoto", value: "kyoto" },
          { label: "Tokyo", value: "tokyo" },
        ],
        label: "Japan",
        value: "japan",
      },
      {
        children: [
          { label: "Isfahan", value: "isfahan" },
          { label: "Tehran", value: "tehran" },
        ],
        label: "Iran",
        value: "iran",
      },
    ],
    label: "Asia",
    value: "asia",
  },
  {
    children: [
      {
        children: [
          { label: "Berlin", value: "berlin" },
          { label: "Hamburg", value: "hamburg" },
        ],
        label: "Germany",
        value: "germany",
      },
      {
        children: [
          { label: "Lisbon", value: "lisbon" },
          { label: "Porto", value: "porto" },
        ],
        label: "Portugal",
        value: "portugal",
      },
    ],
    label: "Europe",
    value: "europe",
  },
];

const Example = () => (
  <Cascader defaultValue="porto" items={places}>
    <CascaderTrigger aria-label="City">
      <CascaderValue placeholder="Pick a city" />
    </CascaderTrigger>
    <CascaderContent aria-label="Cities">
      <CascaderSearch placeholder="Search places" />
      <CascaderEmpty />
      <CascaderList />
    </CascaderContent>
  </Cascader>
);

export default Example;
