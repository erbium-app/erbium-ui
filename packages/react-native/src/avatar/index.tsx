import * as React from "react";
import { Image } from "react-native";
import type { ImageProps } from "react-native";

import { createPartContext } from "#internal/context";
import { isFunction, Part } from "#internal/part";
import type { ViewPartProps, StateValues } from "#internal/part";

type ImageLoadingStatus = "idle" | "loading" | "loaded" | "error";

interface AvatarState extends StateValues {
  imageLoadingStatus: ImageLoadingStatus;
}

type AvatarRootProps = ViewPartProps<AvatarState>;

interface AvatarImageProps extends Omit<ImageProps, "className" | "src"> {
  className?: string | ((state: AvatarState) => string | undefined) | undefined;
  onLoadingStatusChange?: ((status: ImageLoadingStatus) => void) | undefined;
  /** The address of the image. */
  src?: string | undefined;
}

interface AvatarFallbackProps extends ViewPartProps<AvatarState> {
  /** Milliseconds to wait before it shows, so a fast image never flashes it. */
  delay?: number | undefined;
}

interface AvatarContext {
  setStatus: (status: ImageLoadingStatus) => void;
  state: AvatarState;
}

const [Context, useAvatar] = createPartContext<AvatarContext>("Avatar.Root");

const Root = (props: AvatarRootProps) => {
  const [status, setStatus] = React.useState<ImageLoadingStatus>("idle");

  const context = React.useMemo(
    () => ({ setStatus, state: { imageLoadingStatus: status } }),
    [status]
  );

  return (
    <Context.Provider value={context}>
      <Part as="view" props={props} state={context.state} />
    </Context.Provider>
  );
};

const LoadingImage = ({
  className,
  onError,
  onLoad,
  onLoadingStatusChange,
  source,
  src,
  ...props
}: AvatarImageProps) => {
  const { setStatus, state } = useAvatar("Avatar.Image");

  const report = (status: ImageLoadingStatus) => {
    setStatus(status);
    onLoadingStatusChange?.(status);
  };

  React.useLayoutEffect(() => {
    setStatus("loading");

    return () => {
      setStatus("idle");
    };
  }, [setStatus]);

  if (state.imageLoadingStatus === "error") {
    return null;
  }

  // oxlint-disable-next-line anti-slop/no-known-value-widening -- `className` reaches the image only where Uniwind adds it.
  const own: { className?: string | undefined } = {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion, anti-slop/require-safety-comment-for-type-assertion -- `isFunction` widens the result; the prop's type says what it returns.
    className: (isFunction(className) ? className(state) : className) as
      | string
      | undefined,
  };

  return (
    <Image
      {...own}
      {...props}
      onError={(event) => {
        onError?.(event);
        report("error");
      }}
      onLoad={(event) => {
        onLoad?.(event);
        report("loaded");
      }}
      source={src === undefined ? source : { uri: src }}
    />
  );
};

/** The picture. It leaves its place to the fallback when it cannot load. */
const AvatarImage = (props: AvatarImageProps) => {
  const { source, src } = props;

  // Another picture starts over, even after one that failed.
  return src === undefined && source === undefined ? null : (
    <LoadingImage key={src ?? JSON.stringify(source)} {...props} />
  );
};

/** Stands in until the picture has loaded. */
const Fallback = ({ delay = 0, ...props }: AvatarFallbackProps) => {
  const { state } = useAvatar("Avatar.Fallback");
  const [isDelayed, setIsDelayed] = React.useState(delay > 0);

  React.useEffect(() => {
    if (delay <= 0 || !isDelayed) {
      return;
    }

    const timer = setTimeout(() => {
      setIsDelayed(false);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [delay, isDelayed]);

  return state.imageLoadingStatus === "loaded" ||
    (delay > 0 && isDelayed) ? null : (
    <Part as="view" props={props} state={state} />
  );
};

/** A picture of someone, with something to show without it. */
const Avatar = { Image: AvatarImage, Fallback, Root };

export { Avatar };

export type {
  AvatarFallbackProps,
  AvatarImageProps,
  AvatarRootProps,
  AvatarState,
  ImageLoadingStatus,
};
