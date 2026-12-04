import { Truncate } from "@erbium/ui/components/truncate";

const summary =
  "The new onboarding flow shortens sign-up to three steps, keeps the workspace name from the invite, and asks for a role only when the team has more than one.";

export default function TruncateLinesExample() {
  return (
    <div className="flex w-72 flex-col gap-group">
      <Truncate lines={2}>{summary}</Truncate>
      <Truncate lines={2} variant="fade">
        {summary}
      </Truncate>
    </div>
  );
}
