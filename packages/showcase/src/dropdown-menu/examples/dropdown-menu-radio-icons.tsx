import { Button } from "@erbium/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@erbium/ui/components/dropdown-menu";
import { Icon } from "@erbium/ui/components/icon";
import {
  MenuGroup,
  MenuLabel,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
} from "@erbium/ui/components/menu";
import * as React from "react";

export default function DropdownMenuRadioIconsExample() {
  const [paymentMethod, setPaymentMethod] = React.useState("card");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Payment Method
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-56">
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
