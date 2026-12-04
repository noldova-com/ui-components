/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";

import { ClockTokens } from "../../../src/app/models/clock-tokens";
import { TooltipTokens } from "../../../src/app/models/tooltip-tokens";
import { TooltipPace } from "../../../src/app/services/tooltip-pace";
import { TestTimeSource } from "../../fixtures/test-time-source";

describe("TooltipPace", () => {
  it("tells a waiting show's owner when another schedule or cancel() ends the wait, and not when the owner cancels it or the show comes", () => {
    const source = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: source }, { provide: TooltipTokens.restDelay, useValue: 100 }] });
    const pace = TestBed.inject(TooltipPace);
    const events: string[] = [];

    pace.schedule(() => events.push("first shown"), false, () => events.push("first dropped"));
    pace.schedule(() => events.push("second shown"), false, () => events.push("second dropped"));
    pace.cancel();
    const cancelThird = pace.schedule(() => events.push("third shown"), false, () => events.push("third dropped"));
    cancelThird();
    pace.schedule(() => events.push("fourth shown"), false, () => events.push("fourth dropped"));
    source.advance(100);
    pace.cancel();

    expect([events, pace.isWaiting]).toEqual([["first dropped", "second dropped", "fourth shown"], false]);
  });
});
