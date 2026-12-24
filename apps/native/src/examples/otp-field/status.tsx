import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import { OTPField } from "@erbium/ui-native/components/otp-field";
import * as React from "react";

const Example = () => {
  const [code, setCode] = React.useState("");
  const [checked, setChecked] = React.useState("");
  const isComplete = code.length === 6;
  const isValidating = isComplete && checked !== code;
  const isValid = !isComplete || isValidating || code === "123456";

  React.useEffect(() => {
    if (!isValidating) {
      return;
    }

    const timer = setTimeout(() => {
      setChecked(code);
    }, 1500);

    return () => {
      clearTimeout(timer);
    };
  }, [code, isValidating]);

  return (
    <Field className="items-center" invalid={!isValid}>
      <FieldLabel>Verification code</FieldLabel>
      <OTPField
        groups={[3, 3]}
        length={6}
        onValueChange={setCode}
        validation={{ isTouched: true, isValid, isValidating }}
        value={code}
        verifiedValue={isValid ? checked : undefined}
      />
      <FieldDescription>The right code is 123456.</FieldDescription>
      <FieldError>This code is not right. Try 123456.</FieldError>
    </Field>
  );
};

export default Example;
