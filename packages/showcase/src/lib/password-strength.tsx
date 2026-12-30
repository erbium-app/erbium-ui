import {
  Meter,
  MeterLabel,
  MeterSegments,
  MeterValue,
} from "@erbium/ui/components/meter";

/** One level for each segment, from the weakest. */
const levels = [
  { label: "Weak", variant: "error" },
  { label: "Fair", variant: "warning" },
  { label: "Good", variant: "success" },
  { label: "Strong", variant: "success" },
] as const;

const minLength = 8;

/** From 1 to 4, for length and variety, or 0 with nothing typed. Use zxcvbn for a real estimate. */
const scorePassword = (password: string) => {
  if (password.length < minLength) {
    return password === "" ? 0 : 1;
  }

  const kinds = [/[a-z]/u, /[A-Z]/u, /\d/u, /[^\dA-Za-z]/u].filter((kind) =>
    kind.test(password)
  ).length;

  const points = kinds + (password.length >= 14 ? 1 : 0);

  return Math.min(levels.length, Math.max(1, points));
};

/** How hard a new password is to guess, as a word and a row of segments. */
const PasswordStrength = ({ password }: { password: string }) => {
  const score = scorePassword(password);
  const level = levels[score - 1];

  return (
    <Meter
      value={score}
      max={levels.length}
      variant={level?.variant ?? "default"}
      getAriaValueText={() => level?.label ?? "Not entered"}
    >
      <MeterLabel>Password strength</MeterLabel>
      <MeterValue>{() => level?.label ?? ""}</MeterValue>
      <MeterSegments count={levels.length} />
    </Meter>
  );
};

export { PasswordStrength };
