import {
  Cascader,
  CascaderClear,
  CascaderContent,
  CascaderLevelHeader,
  CascaderList,
  CascaderTrigger,
  CascaderValue,
} from "@erbium/ui-native/components/cascader";
import type { CascaderNode } from "@erbium/ui-native/components/cascader";
import { Icon } from "@erbium/ui-native/components/icon";

const permissions: CascaderNode[] = [
  {
    children: [
      { label: "Read files", value: "files-read" },
      { label: "Edit files", value: "files-edit" },
    ],
    icon: <Icon name="folder-01" />,
    label: "Files",
    value: "files",
  },
  {
    children: [
      { label: "Invite people", value: "people-invite" },
      { label: "Remove people", value: "people-remove" },
    ],
    icon: <Icon name="user" />,
    label: "People",
    value: "people",
  },
];

const Example = () => (
  <Cascader defaultValue={["files-read"]} items={permissions} multiple>
    <CascaderTrigger aria-label="Permissions">
      <CascaderValue placeholder="No permissions" />
    </CascaderTrigger>
    <CascaderContent aria-label="Permissions" snapPoints={[0.5]}>
      <CascaderLevelHeader />
      <CascaderList />
      <CascaderClear />
    </CascaderContent>
  </Cascader>
);

export default Example;
