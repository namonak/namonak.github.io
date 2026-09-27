import { spawnSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const fixturePath = join(
  process.cwd(),
  "src/content/blog/test-home-navigation/korean-tag.md",
);
const fixtureDirectory = dirname(fixturePath);

describe("home navigation", () => {
  it("builds twelve recent posts and linked category and Korean tag indexes", async () => {
    await mkdir(fixtureDirectory, { recursive: true });
    await writeFile(
      fixturePath,
      `---
title: "홈 탐색 검증"
description: "정적 홈 탐색 검증용 글입니다."
publishedAt: 2099-01-01
category: "test-home-navigation"
tags: ["ai-agent", "우선순위큐"]
---

홈 탐색 검증 본문입니다.
`,
    );

    try {
      const result = spawnSync("npm", ["run", "build"], {
        cwd: process.cwd(),
        encoding: "utf8",
      });

      expect(result.status, result.stderr).toBe(0);
      const homeHtml = await readFile(
        join(process.cwd(), "dist", "index.html"),
        "utf8",
      );

      expect(homeHtml.match(/class="post-card"/g)).toHaveLength(12);
      expect(homeHtml).toContain('href="/categories/"');
      expect(homeHtml).toContain('href="/categories/ai/"');
      expect(homeHtml).toContain('href="/tags/ai-agent/"');
      expect(homeHtml).toContain(
        'href="/tags/%EC%9A%B0%EC%84%A0%EC%88%9C%EC%9C%84%ED%81%90/"',
      );
    } finally {
      await rm(fixturePath, { force: true });
      await rm(fixtureDirectory, { recursive: true, force: true });
    }
  });
});
