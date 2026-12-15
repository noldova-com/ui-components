/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { ChromiumProcesses } from "./chromium-processes.ts";
import { ChromiumTrace } from "./chromium-trace.ts";
import type { IVitestConfigureContext } from "./interfaces/i-vitest-configure-context.ts";
import type { IVitestInstance } from "./interfaces/i-vitest-instance.ts";
import { StuckTestLimits } from "./stuck-test-limits.ts";
import StuckTestReporter from "./stuck-test-reporter.ts";

// Adds the stuck test reporter to a Vitest run from its configuration, beside the reporters the command line names. Angular's builder drops the
// configuration's own reporters when the command line names any, and Vitest makes its reporters from the resolved configuration only once its plugins
// are configured, so the plugin adds its reporter there. A reporter Vitest loads by its path runs in Vite's module runner, whose stack mapping fails
// on that module's frames, and Playwright reads the stack of each call it makes, so the reporter comes from this configuration's own import instead.
export class StuckTestPlugin {
  public readonly name: string = "noldova:stuck-test-reporter";
  private readonly limits: StuckTestLimits;
  private readonly isArmedEarly: boolean;
  private readonly isTraced: boolean;
  private readonly runs: WeakSet<IVitestInstance> = new WeakSet();

  public constructor(limits: StuckTestLimits = StuckTestLimits.DEFAULT, isArmedEarly: boolean = false, isTraced: boolean = false) {
    this.limits = limits;
    this.isArmedEarly = isArmedEarly;
    this.isTraced = isTraced;
  }

  // Vitest calls the hook once for each project, without the plugin as this.
  public readonly configureVitest: (context: IVitestConfigureContext) => void = context => {
    if (this.runs.has(context.vitest))
      return;
    this.runs.add(context.vitest);
    context.vitest.config.reporters.push(new StuckTestReporter(this.limits, this.isArmedEarly, new ChromiumProcesses(), this.isTraced ? new ChromiumTrace() : null));
  };
}
