import { Icon } from "@erbium/ui-native/components/icon";
import {
  Marker,
  MarkerContent,
  MarkerIcon,
} from "@erbium/ui-native/components/marker";

const Example = () => (
  <Marker className="justify-center">
    <MarkerIcon>
      <Icon name="git-branch" />
    </MarkerIcon>
    <MarkerContent>Branched from an earlier reply</MarkerContent>
  </Marker>
);

export default Example;
