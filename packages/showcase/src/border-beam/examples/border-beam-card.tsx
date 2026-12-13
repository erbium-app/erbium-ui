import { BorderBeam } from "@erbium/ui/blocks/border-beam";
import { Button } from "@erbium/ui/components/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@erbium/ui/components/card";
import { useState } from "react";

export default function BorderBeamCardExample() {
  const [saves, setSaves] = useState(0);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-group">
      {/* Card clips its content, so the beam sits beside it in a wrapper with the same radius. */}
      <div className="relative w-full rounded-xl">
        <Card>
          <CardHeader>
            <CardTitle>Weekly report</CardTitle>
            <CardDescription>Saved to Reports.</CardDescription>
          </CardHeader>
        </Card>
        <BorderBeam key={saves} className="border-beam-success" />
      </div>
      <Button
        variant="outline"
        onClick={() => {
          setSaves((count) => count + 1);
        }}
      >
        Replay
      </Button>
    </div>
  );
}
