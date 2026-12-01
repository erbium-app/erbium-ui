import { describe, expect, it } from "vite-plus/test";

import { isExampleEmail } from "./email-validation";

describe("example email validation", () => {
  it.each(["a@b.c", "a@..b", "a@...", "ü@é.x"])(
    "accepts the existing valid address shape %s",
    (value) => {
      expect(isExampleEmail(value)).toBeTruthy();
    }
  );

  it.each(["", "@b.c", "a@.b", "a@b.", "a@b", "a@b.c@d", "a b@c.d"])(
    "rejects an incomplete or malformed address %s",
    (value) => {
      expect(isExampleEmail(value)).toBeFalsy();
    }
  );
});
