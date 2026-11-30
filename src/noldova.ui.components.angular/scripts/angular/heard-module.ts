/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestTestModule } from "./interfaces/i-vitest-test-module.ts";

// A test file the stuck test reporter watches: when it last heard from the file, and whether its tests have started, which ends its loading.
export class HeardModule {
  public readonly module: IVitestTestModule;
  public heard: number;
  public isLoaded: boolean = false;

  public constructor(module: IVitestTestModule, heard: number) {
    this.module = module;
    this.heard = heard;
  }
}
