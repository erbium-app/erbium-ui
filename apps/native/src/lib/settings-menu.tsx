import { Button } from "@erbium/ui-native/components/button";
import { Icon } from "@erbium/ui-native/components/icon";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@erbium/ui-native/components/menu";
import { reloadAppAsync } from "expo";
import { I18nManager } from "react-native";
import { Uniwind, useUniwind } from "uniwind";

const themes = ["light", "dark", "system"] as const;

/** Theme and reading direction, to look at every example in each. */
const SettingsMenu = () => {
  const { hasAdaptiveThemes, theme } = useUniwind();

  return (
    <Menu>
      <MenuTrigger
        render={
          <Button aria-label="Appearance" size="icon-sm" variant="ghost">
            <Icon name="settings-01" />
          </Button>
        }
      />
      <MenuContent align="end">
        <MenuRadioGroup
          onValueChange={(next) => {
            const chosen = themes.find((name) => name === next);

            if (chosen !== undefined) {
              Uniwind.setTheme(chosen);
            }
          }}
          value={hasAdaptiveThemes ? "system" : theme}
        >
          <MenuRadioItem value="light">Light</MenuRadioItem>
          <MenuRadioItem value="dark">Dark</MenuRadioItem>
          <MenuRadioItem value="system">System</MenuRadioItem>
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuCheckboxItem
          checked={I18nManager.isRTL}
          onCheckedChange={(isRTL) => {
            I18nManager.allowRTL(isRTL);
            I18nManager.forceRTL(isRTL);
            void reloadAppAsync();
          }}
        >
          Right to left
        </MenuCheckboxItem>
      </MenuContent>
    </Menu>
  );
};

const renderSettingsMenu = () => <SettingsMenu />;

export { renderSettingsMenu };
