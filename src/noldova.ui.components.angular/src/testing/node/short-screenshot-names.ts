/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { createHash } from "node:crypto";
import { basename, dirname, extname, join } from "node:path";

import "@noldova/context.core";

import type { IScreenshotCommandContext } from "./interfaces/i-screenshot-command-context.js";
import type { IScreenshotOptions } from "./interfaces/i-screenshot-options.js";
import type { ISavedScreenshot } from "./interfaces/i-saved-screenshot.js";

// Vitest's screenshot command, with a file name too long to save shortened. Vitest names a failed test's screenshot after the test's full name, and a
// name past the 255 bytes macOS, Linux and Windows allow fails with ENAMETOOLONG and loses the screenshot. A vitest.config.mts puts this in place of
// Vitest's own __vitest_screenshot command, which does what takeAsync does after the name: the Playwright provider's __vitest_takeScreenshot takes the
// screenshot, and the result is the path, the base64 image or both, as the options ask.
export class ShortScreenshotNames {
  public static readonly NAME_LIMIT: number = 255;
  public static readonly KEPT: number = 100;
  private static readonly TAKE: string = "__vitest_takeScreenshot";
  private static readonly HASH: string = "sha256";
  private static readonly HASH_LENGTH: number = 16;
  private static readonly SEPARATOR: string = "-";
  private static readonly BASE64: BufferEncoding = "base64";

  public readonly screenshot: (context: IScreenshotCommandContext, name: string, options?: IScreenshotOptions) => Promise<string | ISavedScreenshot> =
    (context, name, options = {}) => this.takeAsync(context, name, options);

  // A path whose file name fits in the kept bytes, a hyphen, the hash and its extension stays as it is. A longer one keeps its folder, the name's first
  // 100 bytes, never cut inside a character, then a hyphen, 16 hexadecimal digits of the whole name's SHA-256 and the extension, so a path stays short
  // enough to unpack anywhere and two names that share their start still differ.
  public static shorten(path: string): string {
    const name = basename(path);
    const extension = extname(name);
    if (Buffer.byteLength(name) <= ShortScreenshotNames.KEPT + ShortScreenshotNames.SEPARATOR.length + ShortScreenshotNames.HASH_LENGTH + Buffer.byteLength(extension))
      return path;
    const hash = createHash(ShortScreenshotNames.HASH).update(name).digest("hex").slice(0, ShortScreenshotNames.HASH_LENGTH);
    let cut = String.empty;
    for (const character of name.slice(0, name.length - extension.length)) {
      if (Buffer.byteLength(cut + character) > ShortScreenshotNames.KEPT)
        break;
      cut += character;
    }
    return join(dirname(path), `${cut}${ShortScreenshotNames.SEPARATOR}${hash}${extension}`);
  }

  private async takeAsync(context: IScreenshotCommandContext, name: string, options: IScreenshotOptions): Promise<string | ISavedScreenshot> {
    const save = options.save ?? true;
    const base64 = save ? options.base64 : true;
    // The provider saves to the path when there is one, and otherwise under the name.
    const target = options.path ?? name;
    const short = ShortScreenshotNames.shorten(target);
    const sent = Object.isUndefined(options.path) ? { ...options, save, base64 } : { ...options, save, base64, path: short };
    const taken = await context.triggerCommand(ShortScreenshotNames.TAKE, Object.isUndefined(options.path) ? short : name, sent);
    if (short !== target)
      context.project.vitest.logger.log(`Screenshot of "${basename(target)}": ${taken.path}`);
    if (!save)
      return Buffer.from(taken.buffer).toString(ShortScreenshotNames.BASE64);
    return base64 === true ? { path: taken.path, base64: Buffer.from(taken.buffer).toString(ShortScreenshotNames.BASE64) } : taken.path;
  }
}
