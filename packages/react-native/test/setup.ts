import { beforeEach, jest } from "@jest/globals";

import { resetLayout } from "#test/layout";

beforeEach(() => {
  jest.useFakeTimers();
  resetLayout();
});
