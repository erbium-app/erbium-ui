import { Button } from "@erbium/ui-native/components/button";
import type { ButtonProps } from "@erbium/ui-native/components/button";
import {
  Dialog,
  DialogClose,
  DialogOverlay,
  DialogPopup,
  DialogPortal,
  DialogTrigger,
  DialogViewport,
} from "@erbium/ui-native/components/dialog";
import { Icon } from "@erbium/ui-native/components/icon";
import type { IconProps } from "@erbium/ui-native/components/icon";
import * as React from "react";
import { ScrollView, View } from "react-native";

interface RoundButtonProps extends ButtonProps {
  icon: IconProps["name"];
}

const RoundButton = ({ icon, ...props }: RoundButtonProps) => (
  <Button {...props} className="size-14 rounded-full" size="icon-lg">
    <Icon className="size-5" name={icon} />
  </Button>
);

interface TableOfContentsProps {
  /** The room below the button. The open list keeps the same with the portal's insets. */
  bottom: number;
  /** Reads which page is in view, when the list opens. */
  getCurrent: () => number;
  onSelect: (index: number) => void;
  titles: readonly string[];
}

/** A round button that opens every page's title over the screen, to go straight to one. */
const TableOfContents = ({
  bottom,
  getCurrent,
  onSelect,
  titles,
}: TableOfContentsProps) => {
  const [open, setOpen] = React.useState(false);
  const [current, setCurrent] = React.useState(0);

  const change = (next: boolean) => {
    if (next) {
      setCurrent(getCurrent());
    }

    setOpen(next);
  };

  return (
    <Dialog onOpenChange={change} open={open}>
      <View className="absolute inset-e-6" style={{ bottom }}>
        <DialogTrigger
          render={<RoundButton aria-label="Table of contents" icon="list" />}
        />
      </View>
      <DialogPortal>
        <DialogOverlay className="bg-background opacity-95" />
        <DialogViewport className="items-stretch justify-end">
          <DialogPopup
            aria-label="Table of contents"
            className="flex-1 justify-end"
            pointerEvents="box-none"
          >
            <ScrollView
              className="shrink grow-0"
              contentContainerClassName="items-start gap-related pb-20"
              showsVerticalScrollIndicator={false}
            >
              {titles.map((title, index) => {
                const isCurrent = index === current;

                return (
                  <Button
                    aria-current={isCurrent ? "page" : undefined}
                    className="font-sans-medium min-h-11 rounded-2xl px-4 text-body"
                    key={title}
                    onPress={() => {
                      setOpen(false);
                      onSelect(index);
                    }}
                    size="lg"
                    variant={isCurrent ? "outline" : "ghost"}
                  >
                    {title}
                    {isCurrent ? <Icon name="check" /> : null}
                  </Button>
                );
              })}
            </ScrollView>
            {/* With the viewport's padding this lands on the button that opened the list. */}
            <View className="absolute inset-e-2 bottom-2">
              <DialogClose
                render={<RoundButton aria-label="Close" icon="x" />}
              />
            </View>
          </DialogPopup>
        </DialogViewport>
      </DialogPortal>
    </Dialog>
  );
};

export { TableOfContents };
