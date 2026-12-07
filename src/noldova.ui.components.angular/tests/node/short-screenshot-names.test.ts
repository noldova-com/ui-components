/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";

import { type IScreenshotCommandContext, type IScreenshotLogger, type IScreenshotOptions, type IScreenshotProject, type IScreenshotRun, type ITakenScreenshot,
  ShortScreenshotNames } from "../../src/api/testing-node.ts";

const folder = path.join(path.sep, "work", "failure-screenshots", "spec.ts");
const longName = `${"fails-with-a-title-past-what-a-file-name-may-hold-".repeat(6)}1.png`;
const image = Buffer.from("image");

class SentCommand {
  public readonly command: string;
  public readonly name: string;
  public readonly options: IScreenshotOptions;

  public constructor(command: string, name: string, options: IScreenshotOptions) {
    this.command = command;
    this.name = name;
    this.options = options;
  }
}

// A Vitest project whose run's logger keeps each line it prints.
class RecordingScreenshotProject implements IScreenshotProject, IScreenshotRun, IScreenshotLogger {
  public readonly logged: string[] = [];

  public get vitest(): IScreenshotRun {
    return this;
  }

  public get logger(): IScreenshotLogger {
    return this;
  }

  public log(message: string): void {
    this.logged.push(message);
  }
}

// A browser command's context whose provider answers every screenshot with the same image, at the path or under the name it was sent.
class FakeScreenshotContext implements IScreenshotCommandContext {
  public readonly sent: SentCommand[] = [];
  public readonly project: RecordingScreenshotProject = new RecordingScreenshotProject();

  public get logged(): readonly string[] {
    return this.project.logged;
  }

  public triggerCommand(command: string, name: string, options: IScreenshotOptions): Promise<ITakenScreenshot> {
    this.sent.push(new SentCommand(command, name, options));
    return Promise.resolve({ buffer: image, path: options.path ?? name });
  }
}

describe("ShortScreenshotNames", () => {
  it("keeps a path whose file name is no longer than its cut form, 121 bytes for a .png", () => {
    const fits = path.join(folder, `${"a".repeat(117)}.png`);

    assert.equal(ShortScreenshotNames.shorten(fits), fits);
  });

  it("cuts a file name one byte longer than its cut form", () => {
    const name = path.basename(ShortScreenshotNames.shorten(path.join(folder, `${"a".repeat(118)}.png`)));

    assert.match(name, /^a{100}-[\da-f]{16}\.png$/u);
  });

  it("cuts a file name of about 200 bytes, which fits a file system but makes a path too long to unpack on Windows", () => {
    const named = `${"fails-with-a-title-past-what-a-path-may-hold-".repeat(5)}1.png`;
    const name = path.basename(ShortScreenshotNames.shorten(path.join(folder, named)));

    assert.equal(Buffer.byteLength(named) > 200 && Buffer.byteLength(named) < ShortScreenshotNames.NAME_LIMIT, true);
    assert.equal(named.startsWith(name.slice(0, -"-0123456789abcdef.png".length)), true);
    assert.equal(Buffer.byteLength(name), ShortScreenshotNames.KEPT + "-0123456789abcdef.png".length);
  });

  it("cuts a longer file name to its first 100 bytes, a hyphen, 16 digits of its hash and its extension", () => {
    const short = ShortScreenshotNames.shorten(path.join(folder, longName));
    const name = path.basename(short);

    assert.equal(path.dirname(short), folder);
    assert.match(name, /^fails-with-a-title-past-what-a-file-name-may-hold-[\w-]*-[\da-f]{16}\.png$/u);
    assert.equal(longName.startsWith(name.slice(0, -"-0123456789abcdef.png".length)), true);
    assert.equal(Buffer.byteLength(name), ShortScreenshotNames.KEPT + "-0123456789abcdef.png".length);
  });

  it("gives two long names that share their start names of their own", () => {
    const first = ShortScreenshotNames.shorten(`${longName}-first.png`);
    const second = ShortScreenshotNames.shorten(`${longName}-second.png`);

    assert.notEqual(first, second);
    assert.equal(first.slice(0, -"0123456789abcdef.png".length), second.slice(0, -"0123456789abcdef.png".length));
  });

  it("never splits a character that takes more than one byte", () => {
    const name = ShortScreenshotNames.shorten(`ab${"€".repeat(100)}.png`);

    assert.equal(Buffer.from(name).toString(), name);
    assert.match(name, /^ab€{32}-[\da-f]{16}\.png$/u);
    assert.equal(Buffer.byteLength(name), 98 + "-0123456789abcdef.png".length);
  });

  it("sends Vitest's failure screenshot, which has no path, to the provider under the cut name and logs the long one beside the saved path", async () => {
    const context = new FakeScreenshotContext();

    const saved = await new ShortScreenshotNames().screenshot(context, path.join(folder, longName), { save: true });

    const [sent] = context.sent;
    assert.ok(sent);
    const { command, name, options } = sent;
    assert.equal(command, "__vitest_takeScreenshot");
    assert.equal(name, ShortScreenshotNames.shorten(path.join(folder, longName)));
    assert.deepEqual(options, { save: true, base64: undefined });
    assert.equal(saved, name);
    assert.deepEqual(context.logged, [`Screenshot of "${longName}": ${name}`]);
  });

  it("cuts a long path a test gives and keeps the name Vitest gave", async () => {
    const context = new FakeScreenshotContext();

    const saved = await new ShortScreenshotNames().screenshot(context, "test-name", { path: path.join(folder, longName) });

    const [sent] = context.sent;
    assert.ok(sent);
    const { name, options } = sent;
    assert.equal(name, "test-name");
    assert.deepEqual(options, { path: ShortScreenshotNames.shorten(path.join(folder, longName)), save: true, base64: undefined });
    assert.equal(saved, options.path);
  });

  it("gives the image beside the path when asked for base64, the image alone when not saving and the path alone by default, and logs nothing for a name that fits", async () => {
    const context = new FakeScreenshotContext();
    const command = new ShortScreenshotNames();

    const saved = await command.screenshot(context, "short.png", { base64: true });
    const unsaved = await command.screenshot(context, "short.png", { save: false });
    const plain = await command.screenshot(context, "short.png");

    assert.deepEqual(saved, { path: "short.png", base64: image.toString("base64") });
    assert.equal(unsaved, image.toString("base64"));
    assert.equal(plain, "short.png");
    assert.deepEqual(context.sent.map(t => t.options), [{ base64: true, save: true }, { save: false, base64: true }, { save: true, base64: undefined }]);
    assert.deepEqual(context.logged, []);
  });
});
