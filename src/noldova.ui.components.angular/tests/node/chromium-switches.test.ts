/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ChromiumSwitches } from "../../scripts/angular/chromium-switches.ts";
import type { IConfiguredProvider } from "../../scripts/angular/interfaces/i-configured-provider.ts";
import type { IProviderOptions } from "../../scripts/angular/interfaces/i-provider-options.ts";

class TestProvider implements IConfiguredProvider {
  public readonly options: IProviderOptions;

  public constructor(options: IProviderOptions) {
    this.options = options;
  }
}

describe("ChromiumSwitches", () => {
  const create = (options: IProviderOptions): IConfiguredProvider => new TestProvider(options);
  const plugin = new ChromiumSwitches(create, ChromiumSwitches.NO_BACKGROUND_TASKS);

  it("puts a provider with its switch in place of the configuration's and of a browser's own, and keeps their other options", () => {
    const first = new TestProvider({});
    const own = new TestProvider({ launchOptions: { args: ["--mute-audio"] } });
    const browser = { provider: first, instances: [{ provider: own }, {}] };
    plugin.config({ test: { browser } });

    assert.deepEqual([browser.provider.options, browser.instances.map(instance => instance.provider?.options), first.options], [
      { launchOptions: { args: ["--disable-best-effort-tasks"] } },
      [{ launchOptions: { args: ["--mute-audio", "--disable-best-effort-tasks"] } }, undefined],
      {}
    ]);
  });

  it("adds its switch once when Vite reads the configuration again", () => {
    const browser = { provider: new TestProvider({}) };
    plugin.config({ test: { browser } });
    plugin.config({ test: { browser } });

    assert.deepEqual(browser.provider.options.launchOptions?.args, ["--disable-best-effort-tasks"]);
  });

  it("leaves a configuration without a browser alone", () => {
    assert.doesNotThrow(() => [{}, { test: {} }, { test: { browser: {} } }].forEach(configuration => plugin.config(configuration)));
  });
});
