import {
  Field,
  FieldContent,
  FieldItem,
  FieldLabel,
} from "@erbium/ui/components/field";
import { RadioGroup, RadioGroupItem } from "@erbium/ui/components/radio-group";
import { useTheme } from "@erbium/ui/hooks/use-theme";
import type { Theme } from "@erbium/ui/hooks/use-theme";
import { themePreviews } from "@erbium/ui/lib/theme-previews";

const options: readonly { label: string; value: Theme }[] = [
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
  { label: "System", value: "system" },
];

const isTheme = (value: unknown): value is Theme =>
  value === "light" || value === "dark" || value === "system";

export default function ThemeCardsExample() {
  const { setTheme, theme } = useTheme();

  return (
    <Field className="w-full max-w-lg">
      <RadioGroup
        aria-label="Theme"
        className="grid-cols-1 gap-related sm:grid-cols-3"
        value={theme ?? "system"}
        onValueChange={(value) => {
          if (isTheme(value)) {
            void setTheme(value);
          }
        }}
      >
        {options.map((option) => (
          <FieldItem
            key={option.value}
            variant="card"
            className="gap-0 overflow-hidden p-0"
          >
            <img
              alt=""
              className="aspect-4/3 w-full object-cover"
              height={140}
              src={themePreviews[option.value]}
              width={176}
            />
            <FieldContent className="flex-row items-center gap-related p-panel-sm">
              <RadioGroupItem value={option.value} />
              <FieldLabel className="font-medium">{option.label}</FieldLabel>
            </FieldContent>
          </FieldItem>
        ))}
      </RadioGroup>
    </Field>
  );
}
