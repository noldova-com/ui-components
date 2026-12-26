/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IResizeObservers } from "../../src/app/interfaces/i-resize-observers";
import { BrowserResizeObservers } from "../../src/app/services/browser-resize-observers";

// The browser's own observers, with the document each was made for; null for one that was made for the page alone.
export class WindowResizeObserversFixture implements IResizeObservers {
  public readonly documents: (Document | null)[] = [];
  private readonly observers: BrowserResizeObservers = new BrowserResizeObservers();

  public create(callback: ResizeObserverCallback, of?: Element): ResizeObserver {
    this.documents.push(of?.ownerDocument ?? null);
    return this.observers.create(callback, of);
  }
}
