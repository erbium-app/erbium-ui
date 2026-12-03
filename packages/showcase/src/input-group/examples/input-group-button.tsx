import { CopyButton } from "@erbium/ui/blocks/copy-button";
import { Icon } from "@erbium/ui/components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@erbium/ui/components/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@erbium/ui/components/popover";
import * as React from "react";

const profileUrl = "https://example.com/john-doe";

export default function InputGroupButtonExample() {
  const [isFavorite, setIsFavorite] = React.useState(false);

  return (
    <div className="grid w-full max-w-sm gap-section">
      <InputGroup>
        <InputGroupInput aria-label="Profile URL" value={profileUrl} readOnly />
        <InputGroupAddon align="inline-end">
          <CopyButton
            value={profileUrl}
            aria-label="Copy profile URL"
            render={<InputGroupButton variant="embedded" size="icon-xs" />}
          />
        </InputGroupAddon>
      </InputGroup>
      <InputGroup className="[--radius:9999px]">
        <InputGroupAddon>
          <Popover>
            <PopoverTrigger
              render={
                <InputGroupButton
                  aria-label="Connection information"
                  variant="secondary"
                  size="icon-xs"
                >
                  <Icon name="info" />
                </InputGroupButton>
              }
            />
            <PopoverContent
              align="start"
              className="flex flex-col gap-tight rounded-xl text-caption"
            >
              <p className="font-medium">Your connection is not secure.</p>
              <p>
                You should not enter any sensitive information on this site.
              </p>
            </PopoverContent>
          </Popover>
        </InputGroupAddon>
        <InputGroupAddon className="pl-1.5 text-muted-foreground">
          https://
        </InputGroupAddon>
        <InputGroupInput id="input-secure-19" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            onClick={() => {
              setIsFavorite(!isFavorite);
            }}
            size="icon-xs"
          >
            <Icon
              name="star"
              data-favorite={isFavorite}
              className="data-[favorite=true]:fill-info data-[favorite=true]:stroke-info"
            />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupInput placeholder="Type to search..." />
        <InputGroupAddon align="inline-end">
          <InputGroupButton variant="secondary">Search</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}
