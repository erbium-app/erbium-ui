import { OTPField } from "@erbium/ui/components/otp-field";
import * as React from "react";

export default function OTPFieldControlledExample() {
  const [value, setValue] = React.useState("");

  return (
    <div className="flex flex-col gap-related">
      <OTPField
        aria-label="One-time password"
        length={6}
        value={value}
        onValueChange={setValue}
      />
      <div className="text-center text-caption">
        {value === "" ? (
          <>Enter your one-time password.</>
        ) : (
          <>You entered: {value}</>
        )}
      </div>
    </div>
  );
}
