/** How files reached a dropzone. */
type DropzoneOrigin = "drop" | "paste" | "picker";

/** Why a file was not accepted. Map each reason to localized copy in the UI. */
type FileRejectReason =
  /** A folder, which file intake does not read. */
  | "folder"
  /** Its type or extension is not in `accept`. */
  | "type"
  /** Larger than `maxSize`. */
  | "size"
  /** Empty, often a folder or an unreadable item. */
  | "empty"
  /** Beyond `maxFiles`, counted in batch order. */
  | "count"
  /** The dropzone is disabled. */
  | "disabled";

interface FileRejection {
  file: File;
  reason: FileRejectReason;
}

interface FileRules {
  /**
   * Accepted types, as in an input's `accept`: extensions (`.pdf`), wildcards (`image/*`) and
   * MIME types (`application/json`). Omitted or empty accepts every type.
   */
  accept?: string | undefined;
  /** The most files a batch may add. The first ones, in order, are kept. */
  maxFiles?: number | undefined;
  /** The largest accepted file, in bytes. */
  maxSize?: number | undefined;
}

interface FileCheck {
  accepted: File[];
  rejected: FileRejection[];
}

const parseAccept = (accept: FileRules["accept"]) =>
  (accept ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry !== "");

/** Whether `file` matches `accept`. An empty `accept` matches every file. */
const isFileAccepted = (
  file: Pick<File, "name" | "type">,
  accept: FileRules["accept"]
) => {
  const entries = parseAccept(accept);

  if (entries.length === 0) {
    return true;
  }

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  const group = type.split("/")[0] ?? "";

  return entries.some((entry) => {
    if (entry.startsWith(".")) {
      return name.endsWith(entry);
    }

    if (entry.endsWith("/*")) {
      return type !== "" && group === entry.slice(0, -2);
    }

    return type === entry;
  });
};

/** The `accept` attribute for a file input. */
const acceptAttribute = (accept: FileRules["accept"]) => {
  const entries = parseAccept(accept);

  return entries.length === 0 ? undefined : entries.join(",");
};

/**
 * Splits a batch into accepted files and rejections. Each file keeps its batch order, and a
 * file that fails several rules reports the first: folder, empty, type, size, then count. Valid
 * files are accepted even when others in the batch are rejected.
 */
const checkFiles = (
  files: Iterable<File>,
  { accept, maxFiles, maxSize }: FileRules = {},
  folders: ReadonlySet<File> = new Set()
): FileCheck => {
  const accepted: File[] = [];
  const rejected: FileRejection[] = [];
  const limit = maxFiles ?? Number.POSITIVE_INFINITY;

  for (const file of files) {
    let reason: FileRejectReason | undefined;

    if (folders.has(file)) {
      reason = "folder";
    } else if (file.size === 0 && file.type === "") {
      reason = "empty";
    } else if (!isFileAccepted(file, accept)) {
      reason = "type";
    } else if (maxSize !== undefined && file.size > maxSize) {
      reason = "size";
    } else if (accepted.length >= limit) {
      reason = "count";
    }

    if (reason === undefined) {
      accepted.push(file);
    } else {
      rejected.push({ file, reason });
    }
  }

  return { accepted, rejected };
};

/** Every file rejected for one reason, such as a disabled dropzone. */
const rejectFiles = (
  files: Iterable<File>,
  reason: FileRejectReason
): FileCheck => ({
  accepted: [],
  rejected: Array.from(files, (file) => ({ file, reason })),
});

const FILE_TYPES = new Set(["Files", "application/x-moz-file"]);

/** ProseMirror marks content dragged inside an editor with this type. */
const EDITOR_SLICE_TYPE = "application/x-prosemirror-slice";

/**
 * Whether a drag carries files, from its `dataTransfer.types`. Content dragged inside an editor
 * is never a file drag, even when the browser also lists an image file for it.
 */
const isFileTransfer = (types: Iterable<string> | null | undefined) => {
  const list = [...(types ?? [])];

  return (
    list.some((type) => FILE_TYPES.has(type)) &&
    !list.includes(EDITOR_SLICE_TYPE)
  );
};

/** Bytes as a short readable size, such as `1.8 MB`, in the given locale. */
const formatFileSize = (bytes: number, locale?: Intl.LocalesArgument) => {
  const units = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte"];
  let value = Math.max(0, bytes);
  let unit = 0;

  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }

  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: unit === 0 || value >= 10 ? 0 : 1,
    style: "unit",
    unit: units[unit],
    unitDisplay: "short",
  }).format(value);
};

export {
  acceptAttribute,
  checkFiles,
  formatFileSize,
  isFileAccepted,
  isFileTransfer,
  rejectFiles,
};

export type {
  FileCheck,
  DropzoneOrigin,
  FileRejection,
  FileRejectReason,
  FileRules,
};
