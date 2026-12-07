/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type Injector, effect, untracked } from "@angular/core";

import type { VirtualListComponent } from "../../src/app/components/virtual-list/virtual-list.component";
import { ChangeSignalFixture } from "./change-signal.fixture";
import type { VirtualListReadFixture } from "./virtual-list-read.fixture";
import type { VirtualListSourceFixture } from "./virtual-list-source.fixture";

export class VirtualListSettledFixture {
  // Waits until the list's isSettled reads the given value, checking at once and again each time the signal changes.
  public static untilAsync<T>(list: VirtualListComponent<T>, isSettled: boolean, injector: Injector): Promise<void> {
    return ChangeSignalFixture.untilAsync(() => expect(list.isSettled()).toBe(isSettled), recheck => {
      const watcher = effect(() => {
        list.isSettled();
        untracked(recheck);
      }, { injector });
      return () => watcher.destroy();
    });
  }

  // Answers each read the list asks the source for, as it asks, until the list settles with no read waiting.
  public static async answerUntilSettledAsync(list: VirtualListComponent<string>, source: VirtualListSourceFixture, injector: Injector): Promise<void> {
    for (;;) {
      const waiting = await ChangeSignalFixture.untilAsync((): readonly VirtualListReadFixture[] => {
        const unanswered = source.reads.filter(t => !t.isSettled);
        if (unanswered.length === 0)
          expect(list.isSettled()).toBe(true);
        return unanswered;
      }, recheck => {
        const unlisten = source.asked.listen(recheck);
        const watcher = effect(() => {
          list.isSettled();
          untracked(recheck);
        }, { injector });
        return () => {
          unlisten();
          watcher.destroy();
        };
      });
      if (waiting.length === 0)
        return;
      for (const read of waiting)
        await read.answerAsync();
    }
  }

  // Records the value the list's isSettled has now and each it takes after, as an effect sees it.
  public static record<T>(list: VirtualListComponent<T>, injector: Injector): boolean[] {
    const values: boolean[] = [list.isSettled()];
    effect(() => {
      const value = list.isSettled();
      if (values.at(-1) !== value)
        values.push(value);
    }, { injector });
    return values;
  }
}
