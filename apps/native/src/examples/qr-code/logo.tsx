import { Icon } from "@erbium/ui-native/components/icon";
import {
  QRCode,
  QRCodeImage,
  QRCodeLogo,
} from "@erbium/ui-native/components/qr-code";

const Example = () => (
  <QRCode logoSize={0.24} tone="accent" value="https://ui.erbium.app">
    <QRCodeImage aria-label="Scan to open ui.erbium.app" size="lg">
      <QRCodeLogo>
        <Icon name="globe" />
      </QRCodeLogo>
    </QRCodeImage>
  </QRCode>
);

export default Example;
