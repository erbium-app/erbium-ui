import { useReducer } from "react";

const invert = (value: boolean) => !value;

/** Returns a boolean and a stable callback that flips it, including as an onClick handler. */
export const useToggle = (initialValue = false) =>
  useReducer(invert, initialValue);
