/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { onTestFinished } from "vitest";

import { EmulatedMediaFixture } from "./fixtures/emulated-media.fixture";
import { FocusStartFixture } from "./fixtures/focus-start.fixture";
import { PointerRestFixture } from "./fixtures/pointer-rest.fixture";
import { TimerGlobalsFixture } from "./fixtures/timer-globals.fixture";

TimerGlobalsFixture.record();
// The browser starts a page's pointer inside it, over its root, where a test's component may render, and no script can place it before a real move;
// so the page's first spec file moves it out before its tests, and the first test doesn't pay for the move.
beforeAll(async () => {
  await EmulatedMediaFixture.resetAsync();
  await PointerRestFixture.leavePageAsync();
});
beforeEach(() => {
  FocusStartFixture.reset();
  onTestFinished(async () => {
    try {
      TimerGlobalsFixture.ensureOwn();
    }
    finally {
      await PointerRestFixture.leavePageAsync();
    }
  });
});
