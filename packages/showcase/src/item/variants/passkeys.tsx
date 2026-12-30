import { Button } from "@erbium/ui/components/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@erbium/ui/components/empty";
import { Icon } from "@erbium/ui/components/icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@erbium/ui/components/item";
import { Fragment, useId, useState } from "react";

const saved = [
  { icon: "laptop", id: "laptop", name: "MacBook", used: "Used today" },
  { icon: "smart-phone-01", id: "phone", name: "Phone", used: "Used in May" },
  {
    icon: "key-01",
    id: "key",
    name: "Security key",
    used: "Never used",
  },
] as const;

export default function ItemPasskeysExample() {
  const headingId = useId();

  const [passkeys, setPasskeys] =
    useState<readonly (typeof saved)[number][]>(saved);

  const remove = (id: string) => {
    setPasskeys((current) => current.filter((passkey) => passkey.id !== id));
  };

  return (
    <section
      aria-labelledby={headingId}
      className="flex w-full max-w-lg flex-col gap-group"
    >
      <div className="flex items-center justify-between gap-group">
        <h2 id={headingId} className="text-subtitle">
          Passkeys
        </h2>
        <Button
          variant="outline"
          size="sm"
          disabled={passkeys.length === saved.length}
          onClick={() => {
            // Stands in for `navigator.credentials.create()`.
            setPasskeys(saved);
          }}
        >
          <Icon name="finger-print" data-icon="inline-start" />
          Add passkey
        </Button>
      </div>
      {passkeys.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Icon name="finger-print" />
            </EmptyMedia>
            <EmptyTitle>No passkeys</EmptyTitle>
            <EmptyDescription>
              Sign in with your face, fingerprint or screen lock.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ItemGroup variant="panel">
          {passkeys.map(({ icon, id, name, used }, index) => (
            <Fragment key={id}>
              {index > 0 && <ItemSeparator />}
              <Item>
                <ItemMedia variant="icon">
                  <Icon name={icon} />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{name}</ItemTitle>
                  <ItemDescription>{used}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove ${name}`}
                    onClick={() => {
                      remove(id);
                    }}
                  >
                    Remove
                  </Button>
                </ItemActions>
              </Item>
            </Fragment>
          ))}
        </ItemGroup>
      )}
    </section>
  );
}
