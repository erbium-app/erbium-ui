import type {
  Capabilities,
  FileRef,
  SessionView,
  Target,
} from "@erbium-ui/react/session";
import { Schema } from "effect";

// These destinations and models select scripted sessions only.
export const computers = [
  { id: "demo", label: "Cloud demo", kind: "cloud", online: true },
  { id: "sandbox", label: "Sandbox demo", kind: "server", online: true },
] as const;

// Demo input budgets for the scripted replies. The shared session contract has no window size.
export const inputLimits = new Map([
  ["workspace", 32_000],
  ["quick", 8000],
]);

export const capabilities: Capabilities = {
  steer: true,
  interrupt: true,
  images: true,
  approvals: false,
  questions: false,
  tools: true,
  streaming: true,
  nativeFork: false,
  resume: false,
  history: [],
  models: [
    { id: "workspace", efforts: ["low", "high"] },
    { id: "quick", efforts: [] },
  ],
};

export const target = {
  agentId: "workspace",
  hostId: "demo",
  revision: 1,
  model: "workspace",
};

export const supportsTarget = (choice: Target) => {
  const model = capabilities.models.find(({ id }) => id === choice.model);

  if (
    choice.agentId !== target.agentId ||
    choice.revision !== target.revision
  ) {
    return false;
  }

  return (
    computers.some(({ id, online }) => online && id === choice.hostId) &&
    model !== undefined &&
    (choice.effort === undefined || model.efforts.includes(choice.effort))
  );
};

const uploads = new Map<string, File>();

// oxlint-disable-next-line eslint/require-await -- demo storage implements the asynchronous file host in memory.
export const uploadImage = async (file: File): Promise<FileRef> => {
  const fileId = crypto.randomUUID();
  uploads.set(fileId, file);

  return { fileId, mediaType: file.type, bytes: file.size };
};

const uploadRef = Schema.is(Schema.Struct({ fileId: Schema.String }));

export const uploadedFile = (file: Parameters<typeof uploadRef>[0]) =>
  uploadRef(file) ? uploads.get(file.fileId) : undefined;

/** A small, stable number for a string, so a prompt always draws the same picture. */
const hashOf = (text: string) => {
  let hash = 7;

  for (const character of text) {
    hash = (hash * 31 + (character.codePointAt(0) ?? 0)) % 2_147_483_647;
  }

  return hash;
};

/* A stand-in for an image model: a picture drawn from the prompt as SVG. */
export const drawImage = (seed: number, index: number) => {
  const portrait = index % 2 === 1;
  const width = portrait ? 768 : 1024;
  const height = portrait ? 1024 : 768;
  const hue = seed % 360;

  const circles = Array.from({ length: 5 }, (_, circle) => {
    const value = hashOf(`${String(seed)}-${String(circle)}`);
    const x = value % width;
    const y = Math.floor(value / 256) % height;
    const radius = 80 + (value % 220);
    const tone = (hue + 40 * (circle + 1)) % 360;

    return `<circle cx="${String(x)}" cy="${String(y)}" r="${String(radius)}" fill="hsl(${String(tone)} 70% 60% / 0.55)"/>`;
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${String(hue)} 60% 22%)"/><stop offset="1" stop-color="hsl(${String((hue + 60) % 360)} 70% 45%)"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="40"/></filter></defs><rect width="100%" height="100%" fill="url(#g)"/><g filter="url(#b)">${circles}</g></svg>`;

  return {
    alt: `Generated image ${String(index + 1)}`,
    id: `image-${seed.toString(36)}`,
    src: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    height,
    width,
  };
};

const svgType = "image/svg+xml";

const imageBlob = (src: string) =>
  new Blob([decodeURIComponent(src.slice(src.indexOf(",") + 1))], {
    type: svgType,
  });

export const generatedFile = (prompt: string, index: number): FileRef => {
  const seed = hashOf(`${prompt}#${String(index)}`);
  const image = drawImage(seed, index);

  return {
    fileId: `${image.id}-${String(index)}`,
    mediaType: svgType,
    bytes: imageBlob(image.src).size,
  };
};

export const generatedImage = (file: FileRef) => {
  const match = /^image-(?<seed>[a-z0-9]+)-(?<index>[01])$/u.exec(file.fileId);

  if (!match?.groups || file.mediaType !== svgType) {
    return null;
  }

  const image = drawImage(
    Number.parseInt(match.groups.seed ?? "", 36),
    Number(match.groups.index)
  );

  return { ...image, id: file.fileId, file };
};

// oxlint-disable-next-line eslint/require-await -- demo storage implements the asynchronous file host in memory.
export const resolveFile = async (file: FileRef) => {
  const upload = uploadedFile(file);

  if (upload && upload.type === file.mediaType && upload.size === file.bytes) {
    // oxlint-disable-next-line react-doctor/no-create-object-url-without-revoke -- FileLink revokes on unmount or a late resolution.
    return URL.createObjectURL(upload);
  }

  const image = generatedImage(file);

  if (image) {
    const blob = imageBlob(image.src);

    if (blob.size === file.bytes) {
      // oxlint-disable-next-line react-doctor/no-create-object-url-without-revoke -- FileLink owns the URL after resolution.
      return URL.createObjectURL(blob);
    }
  }

  throw new Error("File unavailable");
};

export interface Saved {
  version: 1;
  view: SessionView;
  activeRun: string | null;
}

const records = Schema.Array(Schema.Struct({}));

const envelope = Schema.is(
  Schema.Struct({
    version: Schema.Literal(1),
    activeRun: Schema.NullOr(Schema.String),
    view: Schema.Struct({
      sessionId: Schema.String,
      state: Schema.String,
      seq: Schema.Int,
      turns: records,
      items: records,
      messages: records,
      questions: records,
      usage: records,
      children: records,
      nativeChildren: records,
      handoffs: records,
    }),
  })
);

/** Only the local demo host supplies snapshots. Check the envelope before replay. */
export const isSaved = (value: unknown): value is Saved => envelope(value);
