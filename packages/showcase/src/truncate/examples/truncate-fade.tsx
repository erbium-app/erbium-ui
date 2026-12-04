import { Truncate } from "@erbium/ui/components/truncate";

const projects = [
  "Inbox",
  "Quarterly planning notes for the design team",
  "Customer interviews",
  "Launch checklist and release notes for version two",
];

export default function TruncateFadeExample() {
  return (
    <ul className="flex w-48 flex-col gap-tight text-control">
      {projects.map((project) => (
        <li key={project} className="flex min-w-0">
          <Truncate variant="fade">{project}</Truncate>
        </li>
      ))}
    </ul>
  );
}
