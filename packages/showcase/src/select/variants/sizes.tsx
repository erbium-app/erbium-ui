import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui/components/select";

const sizes = [
  { label: "Small", size: "sm" },
  { label: "Default", size: "default" },
] as const;

export default function SelectSizesExample() {
  return (
    <div className="flex flex-wrap items-center gap-related">
      {sizes.map(({ label, size }) => (
        <Select key={size}>
          <SelectTrigger
            aria-label={`${label} select`}
            className="w-40"
            size={size}
          >
            <SelectValue placeholder={label} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
            <SelectItem value="banana">Banana</SelectItem>
          </SelectContent>
        </Select>
      ))}
    </div>
  );
}
