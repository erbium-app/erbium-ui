import { DropzoneRoot, DropzoneTrigger } from "./parts";

/**
 * One entry point for files: `Root` receives drops, pastes and picker choices through shared
 * rules, and `Trigger` opens the picker. A `target="page"` root also receives files dropped
 * anywhere on the page, so a composer can take them without the pointer touching it.
 */
const Dropzone = {
  Root: DropzoneRoot,
  Trigger: DropzoneTrigger,
};

export { Dropzone };

export { useDropzone } from "./parts";
