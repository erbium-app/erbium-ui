import { Button } from "@erbium/ui-native/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "@erbium/ui-native/components/dialog";
import { Text } from "@erbium/ui-native/components/text";
import { View } from "react-native";

const sections = [
  "Your account",
  "Your files",
  "Payments",
  "Privacy",
  "Ending the agreement",
];

const Example = () => (
  <Dialog>
    <DialogTrigger
      render={
        <Button className="self-center" variant="outline">
          Terms
        </Button>
      }
    />
    <DialogPanel>
      <DialogHeader>
        <DialogTitle>Terms of use</DialogTitle>
      </DialogHeader>
      <DialogContent className="gap-group">
        {sections.map((title) => (
          <View className="gap-tight" key={title}>
            <Text className="text-control">{title}</Text>
            <Text className="text-muted-foreground">
              You keep the rights to what you make. We keep the service running,
              tell you before the terms change, and delete your files when you
              close the account.
            </Text>
          </View>
        ))}
      </DialogContent>
      <DialogFooter>
        <DialogClose render={<Button>Agree</Button>} />
      </DialogFooter>
    </DialogPanel>
  </Dialog>
);

export default Example;
