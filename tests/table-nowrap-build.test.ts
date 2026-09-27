import { spawnSync } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const fixturePath = join(
  process.cwd(),
  "src/content/blog/test-table-nowrap/fixture.md",
);
const fixtureDirectory = dirname(fixturePath);

describe("table nowrap Markdown marker", () => {
  it("marks only the table immediately after the marker", async () => {
    await mkdir(fixtureDirectory, { recursive: true });
    await writeFile(
      fixturePath,
      `---
title: "표 줄바꿈 검증"
description: "표 스타일 검증용 글입니다."
publishedAt: 2099-01-01
category: "test-table-nowrap"
tags: []
---

| 설명 | 내용 |
| --- | --- |
| 긴 설명 | 작은 화면에서 줄바꿈합니다. |

<!-- table-nowrap -->

| 작업 | 실행 시간 |
| --- | ---: |
| A | 100 |
`,
    );

    try {
      const result = spawnSync("npm", ["run", "build"], {
        cwd: process.cwd(),
        encoding: "utf8",
      });
      expect(result.status, result.stderr).toBe(0);

      const html = await readFile(
        join(
          process.cwd(),
          "dist",
          "test-table-nowrap",
          "fixture",
          "index.html",
        ),
        "utf8",
      );
      expect(html.match(/class="table-nowrap"/g)).toHaveLength(1);
      expect(html).not.toContain("<!-- table-nowrap -->");
    } finally {
      await rm(fixturePath, { force: true });
      await rm(fixtureDirectory, { recursive: true, force: true });
    }
  });
});
