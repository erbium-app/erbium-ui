import { DirectionProvider } from "@erbium/ui-native/components/direction";
import { Slider } from "@erbium/ui-native/components/slider";

const Example = () => (
  <DirectionProvider direction="rtl">
    <Slider aria-label="Volume" defaultValue={30} />
  </DirectionProvider>
);

export default Example;
