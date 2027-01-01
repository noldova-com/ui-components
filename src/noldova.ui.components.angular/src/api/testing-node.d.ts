/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * A saved screenshot that the command also gives back as base64, as Vitest's
 * own command does when a test asks for `base64`.
 */
export interface ISavedScreenshot {
  /**
   * Where the screenshot was saved.
   */
  readonly path: string;

  /**
   * The image, as base64.
   */
  readonly base64: string;
}

/**
 * What the Playwright provider's screenshot command gives back.
 */
export interface ITakenScreenshot {
  /**
   * The image, a Node.js `Buffer` from the provider.
   */
  readonly buffer: Uint8Array;

  /**
   * Where the provider saved it.
   */
  readonly path: string;
}

/**
 * The options a test's or Vitest's own `page.screenshot` sends. The command
 * reads `path`, `save` and `base64` and passes the rest, such as the
 * element, on as they are.
 */
export interface IScreenshotOptions {
  /**
   * Where to save the screenshot; without it, the provider saves it under
   * the command's name.
   */
  readonly path?: string;

  /**
   * Whether to save the screenshot; by default it does.
   */
  readonly save?: boolean;

  /**
   * Whether to give a saved screenshot back as base64 beside its path.
   */
  readonly base64?: boolean | undefined;

  /**
   * Any other option, passed on to the provider as it is.
   */
  readonly [option: string]: unknown;
}

/**
 * The part of a Vitest run's logger that {@link ShortScreenshotNames} prints
 * through.
 */
export interface IScreenshotLogger {
  /**
   * Prints a line in the run's output.
   *
   * @param message The line.
   */
  log(message: string): void;
}

/**
 * The part of a Vitest run that {@link ShortScreenshotNames} uses.
 */
export interface IScreenshotRun {
  /**
   * The run's logger.
   */
  readonly logger: IScreenshotLogger;
}

/**
 * The part of a Vitest project that {@link ShortScreenshotNames} uses.
 */
export interface IScreenshotProject {
  /**
   * The run the project belongs to.
   */
  readonly vitest: IScreenshotRun;
}

/**
 * The part of a Vitest browser command's context that
 * {@link ShortScreenshotNames} uses.
 */
export interface IScreenshotCommandContext {
  /**
   * The project whose run prints the long name beside the saved path.
   */
  readonly project: IScreenshotProject;

  /**
   * Runs another browser command, here the Playwright provider's
   * `__vitest_takeScreenshot`.
   *
   * @param command The command's name.
   * @param name The name the provider saves the screenshot under when the
   * options give no path.
   * @param options The screenshot's options.
   * @returns Resolves with the image and where it was saved.
   */
  triggerCommand(command: string, name: string, options: IScreenshotOptions): Promise<ITakenScreenshot>;
}

/**
 * Vitest's screenshot command, with a file name too long to save shortened:
 * a Node.js tool for a `vitest.config.mts`, which loads in no browser.
 *
 * Vitest names a failed test's screenshot after the test's full name, and a
 * name past the 255 bytes macOS, Linux and Windows allow fails with
 * `ENAMETOOLONG` and loses the screenshot. Put in place of Vitest's own
 * `__vitest_screenshot`, this saves such a screenshot under a short name and
 * prints `Screenshot of "<long file name>": <path>` in the run's output, so
 * the test's full name stays beside it. It shortens a file name when that
 * makes it shorter: a `.png` name of more than 121 bytes. The folder's path
 * stays as it is.
 *
 * @example
 * ```ts
 * import { ShortScreenshotNames } from "@noldova/ui.components.angular/testing/node";
 * import { playwright } from "@vitest/browser-playwright";
 * import { defineConfig } from "vitest/config";
 *
 * export default defineConfig({
 *   test: {
 *     browser: {
 *       enabled: true,
 *       provider: playwright(),
 *       instances: [{ browser: "chromium" }],
 *       commands: { __vitest_screenshot: new ShortScreenshotNames().screenshot }
 *     }
 *   }
 * });
 * ```
 */
export declare class ShortScreenshotNames {
  /**
   * The bytes a file name may take on macOS, Linux and Windows, 255.
   */
  public static readonly NAME_LIMIT: number;

  /**
   * The bytes of a long name that a shortened name keeps at its start, 100.
   */
  public static readonly KEPT: number;

  /**
   * The command, to give a Vitest browser configuration's `commands` as
   * `__vitest_screenshot`. It takes the screenshot through the provider's
   * `__vitest_takeScreenshot`, under the path {@link ShortScreenshotNames.shorten}
   * gives, and answers as Vitest's own command does: the path, the image as
   * base64 when it isn't saved, or both when the options ask for `base64`.
   */
  public readonly screenshot: (context: IScreenshotCommandContext, name: string, options?: IScreenshotOptions) => Promise<string | ISavedScreenshot>;

  /**
   * Shortens a screenshot's path whose file name is too long to keep whole.
   *
   * @param path The screenshot's path.
   * @returns The path as it is when its file name fits in
   * {@link ShortScreenshotNames.KEPT} bytes, a hyphen, 16 hexadecimal digits
   * and its extension; otherwise the same folder, the name's first
   * {@link ShortScreenshotNames.KEPT} bytes, never cut inside a character, a
   * hyphen, 16 hexadecimal digits of the whole name's SHA-256 and its
   * extension.
   * @example
   * ```ts
   * import { ShortScreenshotNames } from "@noldova/ui.components.angular/testing/node";
   *
   * export function shortNameOf(path: string): string {
   *   return ShortScreenshotNames.shorten(path);
   * }
   * ```
   */
  public static shorten(path: string): string;
}
