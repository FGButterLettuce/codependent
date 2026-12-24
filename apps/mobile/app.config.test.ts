import { afterEach, expect, it, vi } from "vite-plus/test";

// Keep config parsing independent of local env files and build credentials.
vi.mock("../../scripts/lib/public-config.ts", () => ({
  loadRepoEnv: () => ({ APP_VARIANT: process.env.APP_VARIANT }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

async function loadConfig(variant: string | undefined) {
  vi.resetModules();
  vi.stubEnv("APP_VARIANT", variant);
  return (await import("./app.config.ts")).default;
}

it.each(["prod"])("rejects APP_VARIANT=%j before selecting production IDs", async (value) => {
  await expect(loadConfig(value)).rejects.toThrow(
    "APP_VARIANT must be development, preview, or production.",
  );
});

it.each([undefined, "production"])(
  "is its own app next to T3 Code for APP_VARIANT=%j",
  async (value) => {
    const config = await loadConfig(value);
    expect(config.name).toBe("Codependent");
    expect(config.ios?.bundleIdentifier).toBe("io.github.fgbutterlettuce.codependent");
    expect(config.android?.package).toBe("io.github.fgbutterlettuce.codependent");
    expect(config.scheme).toBe("codependent");
    // Upstream serves updates to its own app and lists only that app for its links.
    expect(config.updates?.enabled).toBe(false);
    expect(config.ios?.associatedDomains).toBeUndefined();
  },
);
