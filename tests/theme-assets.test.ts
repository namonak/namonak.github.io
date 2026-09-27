import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const repositoryRoot = new URL("../", import.meta.url);

describe("theme assets", () => {
  it("ships the pinned Pretendard font, license, and source record", async () => {
    const source = await readFile(
      new URL("public/fonts/pretendard/SOURCE.md", repositoryRoot),
      "utf8",
    );

    expect(
      existsSync(
        new URL(
          "public/fonts/pretendard/PretendardVariable.woff2",
          repositoryRoot,
        ),
      ),
    ).toBe(true);
    expect(
      existsSync(
        new URL("public/fonts/pretendard/LICENSE.txt", repositoryRoot),
      ),
    ).toBe(true);
    expect(source).toContain("v1.3.9");
    expect(source).toMatch(/SHA-256: [a-f0-9]{64}/);
  });

  it("preloads the local variable font and declares its swap behavior", async () => {
    const [layout, styles] = await Promise.all([
      readFile(new URL("src/layouts/BaseLayout.astro", repositoryRoot), "utf8"),
      readFile(new URL("src/styles/global.css", repositoryRoot), "utf8"),
    ]);

    expect(layout).toContain(
      'href="/fonts/pretendard/PretendardVariable.woff2"',
    );
    expect(styles).toContain('font-family: "Pretendard Variable"');
    expect(styles).toContain("font-display: swap");
  });
});
