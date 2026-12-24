import { OTPField } from "@erbium/ui-native/components/otp-field";

const Example = () => (
  <OTPField
    aria-label="PIN"
    defaultValue="12"
    inputProps={{ autoComplete: "off" }}
    length={4}
    mask
  />
);

export default Example;
