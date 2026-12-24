import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@erbium/ui-native/components/meter";

const Example = () => (
  <Meter max={50} value={36}>
    <MeterLabel>Storage</MeterLabel>
    <MeterValue />
    <MeterTrack>
      <MeterIndicator />
    </MeterTrack>
  </Meter>
);

export default Example;
