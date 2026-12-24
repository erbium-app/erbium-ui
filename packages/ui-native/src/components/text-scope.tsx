import * as React from "react";
import { Text } from "react-native";

import { splitTextClasses } from "#lib/text-class";
import { cn } from "#lib/utils";

const defaultTextClassName = "text-caption text-foreground";

/** The text classes in force, which text and icons take from the component around them. */
const TextClassContext = React.createContext(defaultTextClassName);

/** The size icons take from the control around them. */
const IconClassContext = React.createContext<string | undefined>(undefined);

const isText = (child: React.ReactNode): child is string | number =>
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- React Native draws strings only inside a Text, so text children are told apart from elements.
  typeof child === "string" || typeof child === "number";

const isFragment = (
  child: React.ReactNode
): child is React.ReactElement<React.PropsWithChildren> =>
  React.isValidElement(child) && child.type === React.Fragment;

const needsWrapping = (children: React.ReactNode): boolean =>
  React.Children.toArray(children).some(
    (child) =>
      isText(child) ||
      (isFragment(child) && needsWrapping(child.props.children))
  );

/**
 * Puts each run of plain text in a `Text`, so `<Button>Save {count}</Button>` works. It looks into
 * fragments, but not into components, which wrap their own.
 */
const wrapText = (
  children: React.ReactNode,
  className: string
): React.ReactNode => {
  if (!needsWrapping(children)) {
    return children;
  }

  const parts: React.ReactNode[] = [];
  let run = "";

  const flush = () => {
    if (run.trim() !== "") {
      parts.push(
        <Text className={className} key={`text-${parts.length}`}>
          {run}
        </Text>
      );
    }

    run = "";
  };

  for (const child of React.Children.toArray(children)) {
    if (isText(child)) {
      run += child;
    } else {
      flush();
      parts.push(
        isFragment(child) ? (
          <React.Fragment key={child.key}>
            {wrapText(child.props.children, className)}
          </React.Fragment>
        ) : (
          child
        )
      );
    }
  }

  flush();

  return parts;
};

interface TextScopeProps {
  children?: React.ReactNode;
  className?: string | undefined;
  /** The size of icons inside. */
  iconClassName?: string | undefined;
}

/** Sets the look of the text and icons inside it. Renders no view. */
const TextScope = ({ children, className, iconClassName }: TextScopeProps) => {
  const inherited = React.useContext(TextClassContext);
  const inheritedIcon = React.useContext(IconClassContext);
  const own = cn(inherited, className);

  return (
    <TextClassContext.Provider value={own}>
      <IconClassContext.Provider value={iconClassName ?? inheritedIcon}>
        {wrapText(children, own)}
      </IconClassContext.Provider>
    </TextClassContext.Provider>
  );
};

/** Parts a component's classes, and gives its children the text ones. */
const scoped = (
  className: string,
  children: React.ReactNode,
  iconClassName?: string
) => {
  const { text, view } = splitTextClasses(className);

  return {
    children: (
      <TextScope className={text} iconClassName={iconClassName}>
        {children}
      </TextScope>
    ),
    className: view,
  };
};

export { IconClassContext, scoped, TextClassContext, TextScope };
