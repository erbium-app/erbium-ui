import { CopyButton } from "@erbium/ui/blocks/copy-button";
import { Button } from "@erbium/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@erbium/ui/components/card";
import { Icon } from "@erbium/ui/components/icon";

const codes = [
  "4F7K-29QX",
  "M8TD-61RB",
  "ZC3H-07WN",
  "P5VJ-84LE",
  "K1XS-36GY",
  "R9BU-52FA",
  "H6QM-18TC",
  "W2EN-73DP",
];

const text = codes.join("\n");

const download = () => {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");

  link.href = url;
  link.download = "backup-codes.txt";
  link.click();
  URL.revokeObjectURL(url);
};

export default function CopyButtonBackupCodesExample() {
  return (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Backup codes</CardTitle>
        <CardDescription>
          Each code signs you in once if you lose your authenticator.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul
          dir="ltr"
          className="grid grid-cols-2 gap-related text-center font-mono text-caption"
        >
          {codes.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="gap-related">
        <CopyButton value={text} size="sm" variant="outline" className="flex-1">
          Copy
        </CopyButton>
        <Button
          size="sm"
          variant="outline"
          className="flex-1"
          onClick={download}
        >
          <Icon name="download-01" data-icon="inline-start" />
          Download
        </Button>
      </CardFooter>
    </Card>
  );
}
