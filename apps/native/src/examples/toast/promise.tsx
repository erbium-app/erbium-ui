import { Button } from "@erbium/ui-native/components/button";
import { toast } from "@erbium/ui-native/components/toast";

const upload = async () => {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 2000);
  });
};

const Example = () => (
  <Button
    className="self-center"
    onPress={() => {
      void toast.promise(upload(), {
        error: "Upload failed",
        loading: "Uploading",
        success: "Uploaded",
      });
    }}
    variant="outline"
  >
    Upload
  </Button>
);

export default Example;
