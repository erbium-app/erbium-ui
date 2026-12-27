import type { FileRef } from "@erbium-ui/react/session";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { buttonVariants } from "#classes/button";
import { Button } from "#components/button";
import { cn } from "#lib/utils";

interface FileLinkProps {
  file: FileRef;
  resolveFile: (file: FileRef) => Promise<string>;
  fallback?: ReactNode;
  className?: string;
}

const mediaTypePattern =
  /^[a-z\d][a-z\d!#$&^_.+-]{0,126}\/[a-z\d][a-z\d!#$&^_.+-]{0,126}$/iu;

const validDownload = (source: string) => {
  if (/[\s\\]/u.test(source)) {
    return false;
  }

  const url = new URL(source);

  if (source.startsWith("blob:")) {
    return url.pathname.length > 0;
  }

  return source.startsWith("https://") && !url.username && !url.password;
};

const release = (source: string | undefined) => {
  if (source?.startsWith("blob:") === true) {
    URL.revokeObjectURL(source);
  }
};

const Download = ({
  file,
  resolveFile,
  fallback = "File unavailable",
  className,
}: FileLinkProps) => {
  const valid = mediaTypePattern.test(file.mediaType);

  const [state, setState] = useState<
    { phase: "idle" | "loading" } | "failed" | { href: string }
  >(valid ? { phase: "idle" } : "failed");

  const trigger = useRef<HTMLButtonElement>(null);
  const transferFocus = useRef(false);

  const resource = useRef<{ active: boolean; source?: string }>({
    active: true,
  });

  useEffect(() => {
    const { current } = resource;
    current.active = true;

    return () => {
      current.active = false;
      release(current.source);
    };
  }, []);

  const load = async () => {
    const { current } = resource;
    setState({ phase: "loading" });

    try {
      const source = await resolveFile(file);

      if (!current.active) {
        release(source);

        return;
      }

      if (validDownload(source)) {
        current.source = source;
        transferFocus.current = document.activeElement === trigger.current;
        setState({ href: source });

        return;
      }

      release(source);
    } catch {
      // The resolver can reject for missing files or denied access.
    }

    if (current.active) {
      setState("failed");
    }
  };

  if (state === "failed") {
    return (
      <output data-slot="file-link" className={className}>
        {fallback}
      </output>
    );
  }

  if ("phase" in state) {
    return (
      <Button
        data-slot="file-link"
        className={className}
        ref={trigger}
        state={state.phase}
        loadingLabel="Loading file"
        onClick={() => {
          void load();
        }}
      >
        Load <bdi>{file.mediaType}</bdi>
      </Button>
    );
  }

  return (
    <a
      data-slot="file-link"
      className={cn(buttonVariants(), className)}
      download={file.fileId}
      href={state.href}
      ref={(link) => {
        if (link && transferFocus.current) {
          transferFocus.current = false;
          link.focus();
        }
      }}
    >
      Download <bdi>{file.mediaType}</bdi>
    </a>
  );
};

/** Resolve on activation. Each file owns its temporary URL until replacement or unmount. */
const FileLink = (props: FileLinkProps) => (
  <Download
    key={JSON.stringify([
      props.file.fileId,
      props.file.mediaType,
      props.file.bytes,
    ])}
    {...props}
  />
);

export { FileLink };

export type { FileLinkProps };
