import {
  QRCode,
  QRCodeCaption,
  QRCodeImage,
} from "@erbium/ui-native/components/qr-code";

const Example = () => (
  <QRCode value="https://ui.erbium.app">
    <QRCodeImage aria-label="Scan to open ui.erbium.app" />
    <QRCodeCaption>ui.erbium.app</QRCodeCaption>
  </QRCode>
);

export default Example;
