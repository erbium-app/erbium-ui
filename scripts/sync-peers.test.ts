import { describe, expect, it } from "vite-plus/test";

import { peerRange, syncPeers } from "#scripts/sync-peers";

describe(peerRange, () => {
  it("follows the catalog with a tilde range", () => {
    expect(peerRange("~17.0.6", "18.4.4")).toBe("~18.4.4");
    expect(peerRange("~3.35.2", "3.35.3")).toBe("~3.35.3");
  });

  it("moves a caret range only when the catalog leaves it", () => {
    expect(peerRange("^1.10.0", "^1.12.0")).toBe("^1.10.0");
    expect(peerRange("^1.10.0", "2.0.0")).toBe("^2.0.0");
    expect(peerRange("^0.6.0", "0.7.1")).toBe("^0.7.1");
  });

  it("leaves floors and aliases alone", () => {
    expect(peerRange(">=19.2", "^19.3.1")).toBe(">=19.2");
    expect(peerRange("^1.0.0", "npm:other@2.0.0")).toBe("^1.0.0");
  });

  // Fails when the catalog was moved without `vp run update`.
  it("finds every package's peer ranges in step with the catalog", () => {
    expect(syncPeers(false)).toStrictEqual([]);
  });
});
