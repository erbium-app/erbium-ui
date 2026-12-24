import { OTPField } from "@erbium/ui-native/components/otp-field";

const Example = () => (
  <OTPField
    aria-label="Invite code"
    inputProps={{ autoCapitalize: "characters", autoComplete: "off" }}
    length={5}
    normalizeValue={(value) => value.toUpperCase()}
    validationType="alphanumeric"
  />
);

export default Example;
