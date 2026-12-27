import type { Capabilities } from "@erbium-ui/react/session";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui/components/select";

export const ModelSelector = ({ models }: Pick<Capabilities, "models">) => (
  <Select value={models[0]?.id}>
    <SelectTrigger aria-label="Model">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {models.map((model) => (
        <SelectItem key={model.id} value={model.id}>
          {model.id}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);
