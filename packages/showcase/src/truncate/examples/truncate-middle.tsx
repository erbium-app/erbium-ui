import { TruncateMiddle } from "@erbium/ui/components/truncate";

const files = [
  "quarterly-report-final.pdf",
  "customer-interview-recording-march.mp4",
  "brand-guidelines-2026-revised-version.fig",
];

export default function TruncateMiddleExample() {
  return (
    <ul className="flex w-52 flex-col gap-tight text-control">
      {files.map((file) => (
        <li key={file} className="flex min-w-0">
          <TruncateMiddle text={file} />
        </li>
      ))}
    </ul>
  );
}
