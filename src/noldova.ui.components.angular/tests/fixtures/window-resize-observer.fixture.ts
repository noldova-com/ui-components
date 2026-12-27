/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// A window's own observer that also tells which elements it watches now.
export class WindowResizeObserverFixture implements ResizeObserver {
  public readonly document: Document | null;
  public readonly watched: Set<Element> = new Set();
  private readonly observer: ResizeObserver;

  public constructor(observer: ResizeObserver, document: Document | null) {
    this.observer = observer;
    this.document = document;
  }

  public observe(target: Element, options?: ResizeObserverOptions): void {
    this.watched.add(target);
    this.observer.observe(target, options);
  }

  public unobserve(target: Element): void {
    this.watched.delete(target);
    this.observer.unobserve(target);
  }

  public disconnect(): void {
    this.watched.clear();
    this.observer.disconnect();
  }
}
