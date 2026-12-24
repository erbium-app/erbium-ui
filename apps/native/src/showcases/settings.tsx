import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@erbium/ui-native/components/alert-dialog";
import { Avatar, AvatarFallback } from "@erbium/ui-native/components/avatar";
import { Button } from "@erbium/ui-native/components/button";
import { Icon } from "@erbium/ui-native/components/icon";
import type { IconProps } from "@erbium/ui-native/components/icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@erbium/ui-native/components/item";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui-native/components/select";
import { Switch } from "@erbium/ui-native/components/switch";
import { toast } from "@erbium/ui-native/components/toast";
import type * as React from "react";
import { ScrollView } from "react-native";

const languages = [
  { label: "English", value: "en" },
  { label: "Deutsch", value: "de" },
  { label: "Português", value: "pt" },
];

interface SettingProps {
  /** The control at the end of the row. */
  children: React.ReactNode;
  description?: string | undefined;
  icon: IconProps["name"];
  title: string;
}

const Setting = ({ children, description, icon, title }: SettingProps) => (
  <Item>
    <ItemMedia>
      <Icon className="text-muted-foreground" name={icon} />
    </ItemMedia>
    <ItemContent>
      <ItemTitle>{title}</ItemTitle>
      {description === undefined ? null : (
        <ItemDescription>{description}</ItemDescription>
      )}
    </ItemContent>
    <ItemActions>{children}</ItemActions>
  </Item>
);

const SignOut = () => (
  <AlertDialog>
    <AlertDialogTrigger
      render={<Button variant="ghost-error">Sign out</Button>}
    />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Sign out of this phone?</AlertDialogTitle>
        <AlertDialogDescription>
          Your files stay in your account.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Stay</AlertDialogCancel>
        <AlertDialogCancel
          onPress={() => {
            toast.add({ title: "Signed out", type: "success" });
          }}
          variant="error"
        >
          Sign out
        </AlertDialogCancel>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

const Settings = () => (
  <ScrollView
    className="flex-1"
    contentContainerClassName="gap-section p-4 pb-16"
  >
    <ItemGroup variant="panel">
      <Item>
        <ItemMedia>
          <Avatar size="lg">
            <AvatarFallback>AL</AvatarFallback>
          </Avatar>
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Ada Lovelace</ItemTitle>
          <ItemDescription>ada@example.com</ItemDescription>
        </ItemContent>
      </Item>
    </ItemGroup>
    <ItemGroup variant="panel">
      <Setting description="Mentions and replies" icon="bell" title="Alerts">
        <Switch aria-label="Alerts" defaultChecked />
      </Setting>
      <ItemSeparator />
      <Setting icon="mail-01" title="Weekly summary">
        <Switch aria-label="Weekly summary" />
      </Setting>
      <ItemSeparator />
      <Setting icon="languages" title="Language">
        <Select defaultValue="en" items={languages}>
          <SelectTrigger aria-label="Language" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {languages.map(({ label, value }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Setting>
    </ItemGroup>
    <SignOut />
  </ScrollView>
);

export default Settings;
