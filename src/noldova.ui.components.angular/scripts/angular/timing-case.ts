/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { AngularTestTimingResult } from "./angular-test-timing-result.ts";
import type { TimedTest } from "./timed-test.ts";

// One case of the timing check's own check: what it expects, each small report, whether the check's result holds it, and the limit factor it
// judges with, 2 as in CI unless the case names another, and the accepted times it judges with, none unless the case names some.
export class TimingCase {
  public static readonly CI_FACTOR: number = 2;

  public readonly expectation: string;
  public readonly runs: readonly (readonly TimedTest[] | null)[];
  public readonly factor: number;
  public readonly accepted: ReadonlyMap<string, number>;
  private readonly holdsFor: (result: AngularTestTimingResult | null, failure: string) => boolean;

  public constructor(expectation: string, runs: readonly (readonly TimedTest[] | null)[], holds: (result: AngularTestTimingResult | null, failure: string) => boolean,
    factor: number = TimingCase.CI_FACTOR, accepted: ReadonlyMap<string, number> = new Map<string, number>()) {
    this.expectation = expectation;
    this.runs = runs;
    this.holdsFor = holds;
    this.factor = factor;
    this.accepted = accepted;
  }

  public holds(result: AngularTestTimingResult | null, failure: string): boolean {
    return this.holdsFor(result, failure);
  }
}
