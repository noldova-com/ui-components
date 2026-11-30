/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Writable } from "node:stream";
import { describe, it } from "node:test";

import { ProductNamesCheck } from "../../scripts/checks/product-names-check.ts";
import { ProcessRunner } from "../../scripts/processes/process-runner.ts";

const first = ["Team", "Run"];
const second = ["Commit", "line"];

class ProductNamesCheckResult {
  private static readonly FINDING: string = " names the product ";
  private static readonly GIT: string = "git";
  private static readonly TIMEOUT: number = 60_000;

  public readonly isPassed: boolean;
  public readonly places: readonly string[];

  public constructor(isPassed: boolean, output: string) {
    this.isPassed = isPassed;
    this.places = output.split("\n").filter(t => t.includes(ProductNamesCheckResult.FINDING)).map(t => t.slice(0, t.indexOf(ProductNamesCheckResult.FINDING)));
  }

  public static async runAsync(tracked: ReadonlyMap<string, string | Uint8Array>, untracked: ReadonlyMap<string, string> = new Map()): Promise<ProductNamesCheckResult> {
    const root = await mkdtemp(path.join(tmpdir(), "product-names-check-"));
    const runner = new ProcessRunner();
    try {
      assert.equal((await runner.captureAsync(ProductNamesCheckResult.GIT, ["init", "-q"], root, ProductNamesCheckResult.TIMEOUT)).isSuccessful, true);
      for (const [name, content] of [...tracked, ...untracked]) {
        await mkdir(path.dirname(path.join(root, name)), { recursive: true });
        await writeFile(path.join(root, name), content);
      }
      assert.equal((await runner.captureAsync(ProductNamesCheckResult.GIT, ["add", "--", ...tracked.keys()], root, ProductNamesCheckResult.TIMEOUT)).isSuccessful, true);
      let output = "";
      const sink = new Writable({
        write: (chunk: Buffer, _encoding, done) => {
          output += chunk.toString();
          done();
        }
      });
      const isPassed = await new ProductNamesCheck(root, runner).runAsync(sink);
      return new ProductNamesCheckResult(isPassed, output);
    }
    finally {
      await rm(root, { recursive: true, force: true });
    }
  }
}

describe("ProductNamesCheck", () => {
  it("passes tracked files that name only examples, and leaves the release notes of 0.0.47 and before and untracked files alone", async () => {
    const result = await ProductNamesCheckResult.runAsync(
      new Map([
        ["src/site.ts", "export const name = \"Example\";\nexport const host = \"example.noldova.com\";\nexport const team = \"a team, run by you\";\n"],
        ["CHANGELOG.md", `# Changelog\n\n## 0.0.47\n\n- Every site's header has one look, ${first.join("")}'s.\n\n## 0.0.9\n\n- As ${second.join(" ")} draws it.\n`]
      ]),
      new Map([["notes.md", `${second.join("")}\n`]]));

    assert.equal(result.isPassed, true);
    assert.deepEqual(result.places, []);
  });

  it("fails on each product name in any case or spacing, in any tracked text file, naming the file and line", async () => {
    const result = await ProductNamesCheckResult.runAsync(new Map<string, string | Uint8Array>([
      ["src/a.ts", `export const a = "${first.join("")}";\n`],
      ["src/b.spec.ts", `\nconst host = "${first.join("").toLowerCase()}.noldova.com";\n`],
      ["documents/c.md", `Like ${first.join(" ")} and ${second.join("-").toUpperCase()}.\n`],
      ["d.css", `/* as ${second.join(" ")} draws it */\n`],
      ["e.png", new Uint8Array([137, 80, 78, 71, 0, ...Buffer.from(first.join(""))])],
      ["f.md", `${first.join("_")}, ${first.join("  ")}, ${second.join(" - ")} and ${second.join("__")}\n`]
    ]));

    assert.equal(result.isPassed, false);
    assert.deepEqual(result.places, ["d.css:1", "documents/c.md:1", "documents/c.md:1", "f.md:1", "f.md:1", "f.md:1", "f.md:1", "src/a.ts:1", "src/b.spec.ts:2"]);
  });

  it("fails on a product name in the release notes' opening and in a version's section after 0.0.47, but not in 0.0.47's", async () => {
    const result = await ProductNamesCheckResult.runAsync(new Map([
      ["CHANGELOG.md", `# Changelog\n\nLike ${first.join("")}.\n\n## 0.0.48\n\n- As ${second.join("")} draws it.\n\n## 0.1.0\n\n- ${first.join("")}.\n\n## 0.0.47\n\n- ${first.join("")}.\n`]
    ]));

    assert.equal(result.isPassed, false);
    assert.deepEqual(result.places, ["CHANGELOG.md:3", "CHANGELOG.md:7", "CHANGELOG.md:11"]);
  });
});
