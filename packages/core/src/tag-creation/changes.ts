/* What an action on tags did, and the words for it. */
import type { TagRejection } from "./index";

/** What one action did, for a screen reader to hear. */
interface TagAnnouncement {
  added: string[];
  removed: string[];
  rejected: TagRejection[];
  /** How many tags the value holds after the action. */
  count: number;
  max: number | undefined;
}

const rejectionTexts: Record<
  TagRejection["reason"],
  (tag: string, max: number | undefined) => string
> = {
  duplicate: (tag) => `${tag} is already added`,
  invalid: (tag) => `${tag} is not valid`,
  max: (_tag, max) => `Limit of ${max} reached, remove a tag to add more`,
};

/** The English sentences for one action. */
const describeTagAction = ({
  added,
  count,
  max,
  rejected,
  removed,
}: TagAnnouncement) => {
  const sentences: string[] = [];

  if (added.length > 0) {
    sentences.push(`Added ${added.join(", ")}`);
  }

  if (removed.length > 0) {
    sentences.push(`Removed ${removed.join(", ")}`);
  }

  for (const { reason, tag } of rejected) {
    sentences.push(rejectionTexts[reason](tag, max));
  }

  if (
    added.length > 0 &&
    max !== undefined &&
    count >= max &&
    !rejected.some(({ reason }) => reason === "max")
  ) {
    sentences.push(`Limit of ${max} reached`);
  }

  return [...new Set(sentences)].join(". ");
};

/** The tags in `from` that `tags` does not hold, counting repeats. */
const differenceOfTags = (from: readonly string[], tags: readonly string[]) => {
  const rest = [...tags];

  return from.filter((tag) => {
    const index = rest.indexOf(tag);

    if (index === -1) {
      return true;
    }

    rest.splice(index, 1);

    return false;
  });
};

export { describeTagAction, differenceOfTags };

export type { TagAnnouncement };
