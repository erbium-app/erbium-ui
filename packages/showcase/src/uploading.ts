import type { UploadContext } from "@erbium-ui/react/upload";

/*
 * A stand-in for sending a file to storage, so upload examples show progress, processing and the
 * result. In an app the handler sends the file to a presigned URL and resolves once the server has
 * verified the stored object; the UI only needs the progress and the result.
 */

const pause = async (milliseconds: number, signal: AbortSignal) => {
  // oxlint-disable-next-line promise/avoid-new -- wraps a timer that the upload's signal can stop.
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, milliseconds);

    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new Error("The upload was canceled."));
      },
      { once: true }
    );
  });
};

/** Reports progress over about two seconds, then holds in processing before it resolves. */
const simulateUpload = async (
  file: File,
  { signal, onProgress }: UploadContext
) => {
  const steps = 16;

  for (let step = 1; step <= steps; step += 1) {
    // oxlint-disable-next-line eslint/no-await-in-loop -- progress arrives in order, one step after another.
    await pause(110, signal);
    onProgress(Math.round((file.size * step) / steps));
  }

  await pause(600, signal);

  return { key: `uploads/${file.name}` };
};

export { simulateUpload };
