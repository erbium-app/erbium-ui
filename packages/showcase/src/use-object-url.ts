import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A URL for a picked or cropped file. The last one is revoked when another replaces it and when
 * the example unmounts.
 */
const useObjectUrl = () => {
  const [url, setUrl] = useState<string | null>(null);
  const current = useRef<string | null>(null);

  const show = useCallback((blob: Blob) => {
    if (current.current !== null) {
      URL.revokeObjectURL(current.current);
    }

    // oxlint-disable-next-line react-doctor/no-create-object-url-without-revoke -- revoked above and on unmount.
    current.current = URL.createObjectURL(blob);
    setUrl(current.current);
  }, []);

  useEffect(
    () => () => {
      if (current.current !== null) {
        URL.revokeObjectURL(current.current);
      }
    },
    []
  );

  return [url, show] as const;
};

export { useObjectUrl };
