/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MessageResources } from "../components/message/message.resources.js";

// The message that holds another one in a slot, marked with a class while it does, so only its styles look through its parts for the pointer or the
// focus on the one inside.
export class MessageHolder {
  private static readonly counts: WeakMap<Element, number> = new WeakMap<Element, number>();
  private readonly holder: Element | null;

  public constructor(message: Element) {
    this.holder = message.parentElement?.closest(MessageResources.messageSelector) ?? null;
    this.count(1);
  }

  public leave(): void {
    this.count(-1);
  }

  private count(change: number): void {
    const { holder } = this;
    if (Object.isNull(holder))
      return;
    const count = (MessageHolder.counts.get(holder) ?? 0) + change;
    MessageHolder.counts.set(holder, count);
    holder.classList.toggle(MessageResources.messageHolderClass, count > 0);
  }
}
