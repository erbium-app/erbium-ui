import { beforeEach, jest } from "@jest/globals";
import { Uniwind } from "uniwind";

beforeEach(() => {
  jest.useFakeTimers();
  Uniwind.setTheme("light");
});
