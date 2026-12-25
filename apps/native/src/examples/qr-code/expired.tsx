import { Button } from "@erbium/ui-native/components/button";
import {
  QRCode,
  QRCodeFrame,
  QRCodeImage,
  QRCodeOverlay,
} from "@erbium/ui-native/components/qr-code";
import * as React from "react";

const Example = () => {
  const [code, setCode] = React.useState(1);
  const [isExpired, setIsExpired] = React.useState(true);

  return (
    <QRCode value={`https://ui.erbium.app/invite/${String(code)}`}>
      <QRCodeFrame>
        <QRCodeImage aria-label="Scan to join" />
        {isExpired ? (
          <QRCodeOverlay>
            Code expired
            <Button
              onPress={() => {
                setCode((current) => current + 1);
                setIsExpired(false);
              }}
              size="sm"
            >
              New code
            </Button>
          </QRCodeOverlay>
        ) : null}
      </QRCodeFrame>
    </QRCode>
  );
};

export default Example;
