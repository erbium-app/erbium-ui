import { OTPField } from "@erbium/ui-native/components/otp-field";

const Example = () => (
  <OTPField aria-label="One-time code" groups={[3, 3]} length={6} />
);

export default Example;
