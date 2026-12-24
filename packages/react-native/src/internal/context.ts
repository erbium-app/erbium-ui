import * as React from "react";

/** A context whose parts throw a readable error outside their root. */
const createPartContext = <TValue>(root: string) => {
  const Context = React.createContext<TValue | null>(null);

  const useValue = (part: string): TValue => {
    const value = React.useContext(Context);

    if (value === null) {
      throw new Error(`<${part}> must be inside <${root}>.`);
    }

    return value;
  };

  return [Context, useValue] as const;
};

export { createPartContext };
