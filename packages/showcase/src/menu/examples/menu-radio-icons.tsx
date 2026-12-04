import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuLabel,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import * as React from "react";

export default function MenuRadioIconsExample() {
  const [paymentMethod, setPaymentMethod] = React.useState("card");

  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>
        Payment Method
      </MenuTrigger>
      <MenuContent className="min-w-56">
        <MenuList>
          <MenuGroup>
            <MenuLabel>Select Payment Method</MenuLabel>
            <MenuRadioGroup
              value={paymentMethod}
              onValueChange={setPaymentMethod}
            >
              <MenuRadioItem value="card">
                <Icon name="credit-card" />
                Credit Card
              </MenuRadioItem>
              <MenuRadioItem value="paypal">
                <Icon name="wallet-01" />
                PayPal
              </MenuRadioItem>
              <MenuRadioItem value="bank">
                <Icon name="building-02" />
                Bank Transfer
              </MenuRadioItem>
            </MenuRadioGroup>
          </MenuGroup>
        </MenuList>
      </MenuContent>
    </Menu>
  );
}
