/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { onTestFinished } from "vitest";

import { LateSpinnerComponent } from "../../../../src/app/components/spinner/late-spinner.component";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

describe("LateSpinnerComponent", () => {
  let fixture: ComponentFixture<LateSpinnerComponent>;
  let source: TestTimeSource;

  beforeEach(async () => {
    source = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: source }] });
    fixture = TestBed.createComponent(LateSpinnerComponent);
    await fixture.whenStable();
  });

  it("shows nothing for a second, then a spinner that is no status and has no text", async () => {
    source.advance(999);
    await fixture.whenStable();
    const early = DomFixture.host(fixture).childElementCount;
    source.advance(1);
    await fixture.whenStable();
    const spinner = DomFixture.one(DomFixture.host(fixture), "nol-spinner");

    expect([early, spinner.hasAttribute("role"), spinner.textContent.trim(), source.timerCount]).toEqual([0, false, "", 0]);
  });

  it("keeps the spinner's room from the start, so nothing moves when it comes", async () => {
    AppearanceFixture.apply();
    onTestFinished(() => AppearanceFixture.reset());
    const host = DomFixture.host(fixture);
    const early = [host.childElementCount, getComputedStyle(host).minWidth, host.offsetHeight];
    source.advance(1000);
    await fixture.whenStable();
    const spinner = DomFixture.one(host, "nol-spinner");

    expect(spinner.offsetHeight).toBeGreaterThan(0);
    expect([early, host.offsetHeight]).toEqual([[0, `${spinner.offsetWidth.toString()}px`, spinner.offsetHeight], spinner.offsetHeight]);
  });

  it("ends its wait when it goes", () => {
    const waiting = source.timerCount;
    fixture.destroy();

    expect([waiting, source.timerCount]).toEqual([1, 0]);
  });
});
