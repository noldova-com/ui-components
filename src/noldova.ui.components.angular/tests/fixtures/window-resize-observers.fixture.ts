/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IResizeObservers } from "../../src/app/interfaces/i-resize-observers";
import { BrowserResizeObservers } from "../../src/app/services/browser-resize-observers";
import { WindowResizeObserverFixture } from "./window-resize-observer.fixture";

// The browser's own observers, with the document each was made for; null for one that was made for the page alone.
export class WindowResizeObserversFixture implements IResizeObservers {
  public readonly documents: (Document | null)[] = [];
  private readonly made: WindowResizeObserverFixture[] = [];
  private readonly observers: BrowserResizeObservers = new BrowserResizeObservers();

  public create(callback: ResizeObserverCallback, of?: Element): ResizeObserver {
    const observer = new WindowResizeObserverFixture(this.observers.create(callback, of), of?.ownerDocument ?? null);
    this.documents.push(observer.document);
    this.made.push(observer);
    return observer;
  }

  public documentsWatching(element: Element): readonly (Document | null)[] {
    return this.made.filter(t => t.watched.has(element)).map(t => t.document);
  }
}
