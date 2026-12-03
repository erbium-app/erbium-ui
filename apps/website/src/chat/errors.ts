import { Data } from "effect";

/** A path the workspace has no file at. The model gets the message as the tool's error. */
export class FileNotFound extends Data.TaggedError("FileNotFound")<{
  readonly path: string;
}> {
  override get message() {
    return `No file at ${this.path}.`;
  }
}
