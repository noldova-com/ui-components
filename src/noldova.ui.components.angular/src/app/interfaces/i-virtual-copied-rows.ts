/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { VirtualCopyMessages } from "../models/virtual-copy-messages.js";
import type { VirtualListSource } from "../models/virtual-list-source.js";
import type { VirtualRowCopy } from "../models/virtual-row-copy.js";

export interface IVirtualCopiedRows<T> {
  host(): HTMLElement;
  // The element that holds the rows, or null while a selection can't hold their text.
  list(): HTMLElement | null;
  slots(): readonly HTMLElement[];
  // Whether the list holds the row's item in its range, drawn or hidden.
  isDrawn(index: number): boolean;
  // Whether the row is a hidden one of the range, which has no slot.
  isLeftOut(index: number): boolean;
  isHidden(item: T): boolean;
  // The row's item, when the list holds one that is up to date.
  itemAt(index: number): T | undefined;
  source(): VirtualListSource<T>;
  copied(): ((item: T) => VirtualRowCopy | null) | null;
  messages(): VirtualCopyMessages;
  announce(message: string): void;
  report(error: unknown): void;
}
