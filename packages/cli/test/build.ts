import { execFileSync } from "node:child_process";
import path from "node:path";

/** The tests run the built CLI, so build it first however the run was started. */
export default function build(): void {
  // The `vp` to run is the one that started the tests, which only PATH names.
  // oxlint-disable-next-line sonarjs/no-os-command-from-path
  execFileSync("vp", ["pack"], {
    cwd: path.resolve(import.meta.dirname, ".."),
    stdio: "pipe",
  });
}
