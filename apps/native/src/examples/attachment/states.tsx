import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
} from "@erbium/ui-native/components/attachment";
import { Icon } from "@erbium/ui-native/components/icon";
import { View } from "react-native";

const states = ["done", "uploading", "error"] as const;

const descriptions = {
  done: "2.4 MB",
  error: "Upload failed",
  uploading: "Uploading",
};

const Example = () => (
  <View className="items-center gap-group">
    {states.map((state) => (
      <Attachment className="self-center" key={state} state={state}>
        <AttachmentMedia>
          <Icon name="file-01" />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>quarterly-report.pdf</AttachmentTitle>
          <AttachmentDescription>{descriptions[state]}</AttachmentDescription>
        </AttachmentContent>
        <AttachmentRemove />
      </Attachment>
    ))}
  </View>
);

export default Example;
