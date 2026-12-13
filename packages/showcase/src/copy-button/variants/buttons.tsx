import { CopyButton } from "@erbium/ui/blocks/copy-button";

export default function CopyButtonButtonsExample() {
  return (
    <div className="flex flex-wrap items-center gap-related">
      <CopyButton value="Small" size="icon-xs" variant="outline" />
      <CopyButton value="Medium" size="icon-sm" variant="secondary" />
      <CopyButton value="Large" size="icon-lg" />
      <CopyButton value="Erbium UI" size="sm" variant="outline">
        Copy
      </CopyButton>
      <CopyButton
        value="Erbium UI"
        size="sm"
        variant="outline"
        successLabel="Name copied!"
        errorLabel="Try again"
      >
        Copy project name
      </CopyButton>
    </div>
  );
}
