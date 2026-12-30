import {
  Meter,
  MeterLabel,
  MeterSegments,
  MeterValue,
} from "@erbium/ui/components/meter";

export default function MeterSegmentsExample() {
  return (
    <Meter
      value={3}
      max={5}
      className="w-72"
      getAriaValueText={() => "3 of 5 seats"}
    >
      <MeterLabel>Seats used</MeterLabel>
      <MeterValue>{() => "3 of 5"}</MeterValue>
      <MeterSegments count={5} />
    </Meter>
  );
}
