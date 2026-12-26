/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IConfiguredProvider } from "./interfaces/i-configured-provider.ts";
import type { IProviderOptions } from "./interfaces/i-provider-options.ts";
import type { ITestConfiguration } from "./interfaces/i-test-configuration.ts";

// The Vite plugin that starts the test browser with switches of its own. Angular's builder makes the browser's provider itself and takes no launch
// options, so the plugin puts a provider with the switches in its place. Changing the first one's options would do nothing: Vitest copies them with the
// configuration, while the provider reads the ones it was made with.
export class ChromiumSwitches {
  // Chromium's threads that draw a page's tiles can lose a wake-up: when a tile drawn ahead of need, at the lowest priority, ends just as its thread is
  // asked to give way, the step that waits for that tile is never started, and the page's main thread waits for its last frame for ever. It is in
  // CategorizedWorkerPoolJob::Run, in Chromium's cc/raster/categorized_worker_pool.cc. Without tasks of the lowest priority no tile is drawn that way.
  public static readonly NO_BACKGROUND_TASKS: string = "--disable-best-effort-tasks";

  private static readonly NAME: string = "noldova:chromium-switches";

  private readonly create: (options: IProviderOptions) => IConfiguredProvider;
  private readonly switches: readonly string[];

  public readonly name: string = ChromiumSwitches.NAME;
  public readonly config: (configuration: ITestConfiguration) => void = configuration => {
    const browser = configuration.test?.browser;
    if (browser === undefined)
      return;
    for (const holder of [browser, ...(browser.instances ?? [])])
      if (holder.provider !== undefined)
        holder.provider = this.withSwitches(holder.provider);
  };

  public constructor(create: (options: IProviderOptions) => IConfiguredProvider, ...switches: readonly string[]) {
    this.create = create;
    this.switches = switches;
  }

  private withSwitches({ options }: IConfiguredProvider): IConfiguredProvider {
    const args = options.launchOptions?.args ?? [];
    return this.create({ ...options, launchOptions: { ...options.launchOptions, args: [...args, ...this.switches.filter(name => !args.includes(name))] } });
  }
}
