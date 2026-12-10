import type { Status } from "../types";

/**
 * Facts about setup.sh, kept in one place so the installer page of both languages and the release
 * status page say the same thing. The wording of each language is in en/installer.ts and
 * id/installer.ts. Keep in sync with installer/setup.sh (usage text) and installer/tests/scenarios.sh.
 */
export const installerBuild = {
  version: "1.0.1",
  build: "2e59b5f-11",
  commit: "c56adad",
  patches: 4,
  wazuhTested: "4.14.8",
  status: "labTested" as Status,
};

export type InstallerFacts = typeof installerBuild & {
  statusLabel: string;
  statusNote: string;
  /** Option, default, meaning. */
  options: readonly (readonly [option: string, def: string, meaning: string])[];
  /** Component, need, what is checked, what happens when it is missing. */
  inventory: readonly (readonly [name: string, need: string, check: string, missing: string])[];
  /** Path, owner and mode, content. */
  files: readonly (readonly [path: string, mode: string, content: string])[];
  conflicts: readonly string[];
  testIntro: string;
  /** Scenario, starting point, what was verified, result. */
  tests: readonly (readonly [name: string, start: string, verified: string, result: string])[];
  testSummary: string;
  limits: string;
};
