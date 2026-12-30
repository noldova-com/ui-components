/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { DomType } from "./dom-type.js";
import { MessagePartEdges } from "./message-part-edges.js";

// Keeps what a message's parts draw at their edges, so a render reads only the parts whose elements changed since the last one. A part's
// content can change without the message knowing, as a slot's does, so its elements are watched rather than the message's inputs.
export class MessagePartChanges {
  private readonly content: Element;
  private readonly observer: MutationObserver = new MutationObserver(t => this.take(t));
  private edges: WeakMap<Element, MessagePartEdges> = new WeakMap<Element, MessagePartEdges>();
  private read: readonly unknown[] | null = null;

  public constructor(content: Element) {
    this.content = content;
    this.observer.observe(content, { childList: true, subtree: true });
  }

  public isChanged(inputs: readonly unknown[]): boolean {
    this.take(this.observer.takeRecords());
    const { read } = this;
    this.read = inputs;
    return Object.isNull(read) || inputs.some((t, index) => t !== read[index]);
  }

  public edgesOf(part: Element): MessagePartEdges {
    const edges = this.edges.get(part) ?? MessagePartEdges.of(part);
    this.edges.set(part, edges);
    return edges;
  }

  public stop(): void {
    this.observer.disconnect();
  }

  private take(records: readonly MutationRecord[]): void {
    if (records.length > 0)
      this.read = null;
    // More changes than parts, as when a long list opens: reading every part again costs less than finding the part of each change.
    if (records.length > this.content.children.length) {
      this.edges = new WeakMap<Element, MessagePartEdges>();
      return;
    }
    for (const { target } of records) {
      let part: Node | null = target;
      while (!Object.isNull(part) && part.parentNode !== this.content)
        part = part.parentNode;
      if (DomType.is(part, Element))
        this.edges.delete(part);
    }
  }
}
