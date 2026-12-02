import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_VERSION } from "./version";

const json = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));

describe("version sync", () => {
  it("matches package.json and tauri.conf.json", () => {
    expect(json("../../../package.json").version).toBe(APP_VERSION);
    expect(json("../../../src-tauri/tauri.conf.json").version).toBe(APP_VERSION);
  });
});
