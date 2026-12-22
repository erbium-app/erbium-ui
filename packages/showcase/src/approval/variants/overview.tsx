import {
  Approval,
  ApprovalActions,
  ApprovalCommand,
  ApprovalDescription,
  ApprovalTitle,
} from "@erbium/ui/blocks/approval";
import { Button, ButtonShortcut } from "@erbium/ui/components/button";
import { Card, CardContent } from "@erbium/ui/components/card";
import { useState } from "react";

export default function ApprovalExample() {
  const [answer, setAnswer] = useState("");

  if (answer !== "") {
    return (
      <div className="grid justify-items-start gap-related">
        <output className="text-caption text-muted-foreground">{answer}</output>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setAnswer("");
          }}
        >
          Ask again
        </Button>
      </div>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardContent>
        <Approval>
          <ApprovalTitle>Delete the build output?</ApprovalTitle>
          <ApprovalDescription>
            It runs in acme/website and cannot be undone.
          </ApprovalDescription>
          <ApprovalCommand>rm -rf dist .cache</ApprovalCommand>
          <ApprovalActions>
            <Button
              size="sm"
              variant="outline"
              hotkey="Escape"
              onClick={() => {
                setAnswer("Denied");
              }}
            >
              Deny
              <ButtonShortcut />
            </Button>
            <Button
              size="sm"
              hotkey="Mod+Enter"
              onClick={() => {
                setAnswer("Allowed once");
              }}
            >
              Allow once
              <ButtonShortcut />
            </Button>
          </ApprovalActions>
        </Approval>
      </CardContent>
    </Card>
  );
}
