import { Button } from "@erbium/ui/components/button";
import { FieldLabel } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
} from "@erbium/ui/components/item";
import { Kbd } from "@erbium/ui/components/kbd";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui/components/select";
import { Switch } from "@erbium/ui/components/switch";
import { toast } from "@erbium/ui/components/toast";
import { useDebouncer } from "@tanstack/react-pacer/debouncer";
import { Option, Schema } from "effect";
import { Fragment, useRef } from "react";

const Settings = Schema.Struct({
  displayNames: Schema.String.check(
    Schema.isNonEmpty({ message: "Choose how names are displayed." })
  ),
  disableAnimation: Schema.Boolean,
  emoticons: Schema.Boolean,
  textSize: Schema.String.check(
    Schema.isNonEmpty({ message: "Choose a font size." })
  ),
  homeView: Schema.String.check(
    Schema.isNonEmpty({ message: "Choose a home view." })
  ),
  pointerCursors: Schema.Boolean,
  sendKey: Schema.String.check(
    Schema.isNonEmpty({ message: "Choose how comments are sent." })
  ),
  underlineLinks: Schema.Boolean,
  weekStart: Schema.String.check(
    Schema.isNonEmpty({ message: "Choose the first day of the week." })
  ),
});

const SettingsForm = Schema.toStandardSchemaV1(Settings);

type SettingsValues = typeof Settings.Type;

const defaultSettings: SettingsValues = {
  displayNames: "Username",
  disableAnimation: false,
  emoticons: true,
  textSize: "Default",
  homeView: "Linear Agent (default)",
  pointerCursors: false,
  sendKey: "Mod+Enter",
  underlineLinks: false,
  weekStart: "Sunday",
};

const parseSettings = (value: SettingsValues): SettingsValues | undefined => {
  const parsed = Schema.decodeUnknownOption(Settings)(value);

  return Option.isSome(parsed) ? parsed.value : undefined;
};

const sameSettings = (left: SettingsValues, right: SettingsValues) =>
  JSON.stringify(left) === JSON.stringify(right);

const preferenceSelects = [
  {
    description: "Select which view to display when launching Linear",
    name: "homeView",
    options: ["Linear Agent (default)", "Inbox", "My issues"],
    title: "Default home view",
  },
  {
    description: "Select how names are displayed in the Linear interface",
    name: "displayNames",
    options: ["Username", "Full name"],
    title: "Display names",
  },
  {
    description: "Used for date pickers",
    name: "weekStart",
    options: ["Sunday", "Monday"],
    title: "First day of the week",
  },
] as const;

const interfaceSwitches = [
  {
    description:
      "Change the cursor to a pointer when hovering over any interactive elements",
    name: "pointerCursors",
    title: "Use pointer cursors",
  },
  {
    description: "Always underline links in text content",
    name: "underlineLinks",
    title: "Underline links",
  },
  {
    description:
      "When enabled, GIFs and animated emojis will be static by default and animate only on hover.",
    name: "disableAnimation",
    title: "Disable animated images & emoji",
  },
] as const;

const ItemSettingsPanel = () => {
  const saved = useRef(defaultSettings);

  const save = useDebouncer(
    (value: SettingsValues) => {
      const next = parseSettings(value);

      if (next === undefined || sameSettings(next, saved.current)) {
        return;
      }

      saved.current = next;
      toast.add({ id: "item-settings-saved", title: "Settings saved" });
    },
    { wait: 500 }
  );

  const form = useAppForm({
    defaultValues: defaultSettings,
    listeners: {
      onChange: ({ formApi }) => {
        save.maybeExecute(formApi.state.values);
      },
    },
    validators: { onChange: SettingsForm },
  });

  return (
    <Form form={form} className="flex w-full max-w-2xl flex-col gap-page">
      <ItemGroup variant="panel">
        {preferenceSelects.map((preference, index) => (
          <Fragment key={preference.name}>
            {index > 0 && <ItemSeparator />}
            <form.AppField name={preference.name}>
              {(field) => (
                <Item>
                  <ItemContent>
                    <ItemTitle>{preference.title}</ItemTitle>
                    <ItemDescription>{preference.description}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => {
                        if (value !== null) {
                          field.handleChange(value);
                        }
                      }}
                    >
                      <SelectTrigger size="sm" aria-label={preference.title}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {preference.options.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </ItemActions>
                </Item>
              )}
            </form.AppField>
          </Fragment>
        ))}
        <ItemSeparator />
        <form.AppField name="emoticons">
          {(field) => (
            <Item render={<field.Field orientation="horizontal" />}>
              <ItemContent>
                <ItemTitle>
                  <FieldLabel>Convert text emoticons into emojis</FieldLabel>
                </ItemTitle>
                <ItemDescription>
                  Strings like :) will be converted to 🙂
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <Switch
                  checked={field.state.value}
                  onCheckedChange={(checked) => {
                    field.handleChange(checked);
                  }}
                />
              </ItemActions>
            </Item>
          )}
        </form.AppField>
        <ItemSeparator />
        <form.AppField name="sendKey">
          {(field) => (
            <Item>
              <ItemContent>
                <ItemTitle>Send comments on...</ItemTitle>
                <ItemDescription>
                  Choose which key press is used to submit comments
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <Select
                  value={field.state.value}
                  onValueChange={(value) => {
                    if (value !== null) {
                      field.handleChange(value);
                    }
                  }}
                >
                  <SelectTrigger size="sm" aria-label="Send comments on">
                    <SelectValue>
                      {(value) => (
                        <Kbd
                          hotkey={value === "Enter" ? "Enter" : "Mod+Enter"}
                          useSymbols={false}
                        />
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Mod+Enter">
                      <Kbd hotkey="Mod+Enter" useSymbols={false} />
                    </SelectItem>
                    <SelectItem value="Enter">
                      <Kbd hotkey="Enter" useSymbols={false} />
                    </SelectItem>
                  </SelectContent>
                </Select>
              </ItemActions>
            </Item>
          )}
        </form.AppField>
      </ItemGroup>

      <section
        className="flex flex-col gap-group"
        aria-labelledby="interface-heading"
      >
        <h2 id="interface-heading" className="px-4 text-subtitle">
          Interface and theme
        </h2>
        <ItemGroup variant="panel">
          <Item>
            <ItemContent>
              <ItemTitle>App sidebar</ItemTitle>
              <ItemDescription>
                Customize sidebar item visibility, ordering, and badge style
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button variant="ghost" size="sm">
                Customize
              </Button>
            </ItemActions>
          </Item>
          <ItemSeparator />
          <form.AppField name="textSize">
            {(field) => (
              <Item>
                <ItemContent>
                  <ItemTitle>Font size</ItemTitle>
                  <ItemDescription>
                    Adjust the size of text across the app
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Select
                    value={field.state.value}
                    onValueChange={(value) => {
                      if (value !== null) {
                        field.handleChange(value);
                      }
                    }}
                  >
                    <SelectTrigger size="sm" aria-label="Font size">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Default">Default</SelectItem>
                      <SelectItem value="Small">Small</SelectItem>
                      <SelectItem value="Large">Large</SelectItem>
                    </SelectContent>
                  </Select>
                </ItemActions>
              </Item>
            )}
          </form.AppField>
          {interfaceSwitches.map((preference) => (
            <Fragment key={preference.name}>
              <ItemSeparator />
              <form.AppField name={preference.name}>
                {(field) => (
                  <Item render={<field.Field orientation="horizontal" />}>
                    <ItemContent>
                      <ItemTitle>
                        <FieldLabel>{preference.title}</FieldLabel>
                      </ItemTitle>
                      <ItemDescription>
                        {preference.description}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <Switch
                        checked={field.state.value}
                        onCheckedChange={(checked) => {
                          field.handleChange(checked);
                        }}
                      />
                    </ItemActions>
                  </Item>
                )}
              </form.AppField>
            </Fragment>
          ))}
        </ItemGroup>
      </section>
    </Form>
  );
};

export default ItemSettingsPanel;
