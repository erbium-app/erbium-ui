import { Button } from "@erbium/ui-native/components/button";
import type { ButtonProps } from "@erbium/ui-native/components/button";
import { Icon } from "@erbium/ui-native/components/icon";
import type { IconProps } from "@erbium/ui-native/components/icon";

interface HeaderButtonProps extends ButtonProps {
  icon: IconProps["name"];
}

/** An action in the navigation bar. */
const HeaderButton = ({ icon, ...props }: HeaderButtonProps) => (
  <Button size="icon-lg" variant="ghost" {...props}>
    <Icon className="size-5" name={icon} />
  </Button>
);

export { HeaderButton };
