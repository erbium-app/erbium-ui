import { Avatar, AvatarFallback } from "@erbium/ui/components/avatar";

/** Up to two initials for a workspace, person or organization mark. */
const initialsOf = (name: string) => {
  const words = name
    .trim()
    .split(/\s+/u)
    .filter((word) => word !== "");

  if (words.length === 0) {
    return "?";
  }

  if (words.length === 1) {
    return (words[0] ?? "").slice(0, 2).toUpperCase();
  }

  return `${words[0]?.[0] ?? ""}${words.at(-1)?.[0] ?? ""}`.toUpperCase();
};

/** A compact initials avatar for a workspace. */
const WorkspaceMark = ({
  name,
  className,
}: {
  name: string;
  className?: string;
}) => (
  <Avatar aria-hidden="true" className={className}>
    <AvatarFallback>{initialsOf(name)}</AvatarFallback>
  </Avatar>
);

export { initialsOf, WorkspaceMark };
