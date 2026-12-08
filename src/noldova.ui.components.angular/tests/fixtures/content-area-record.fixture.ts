/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { onTestFinished } from "vitest";

import { ContentMovedEvent } from "../../src/app/models/content-moved-event";
import { ContentAreaEdges } from "./content-area-edges";

// Records the free areas an element reports with nol-content-moved, until the test ends.
export class ContentAreaRecordFixture {
  private readonly element: HTMLElement;
  private readonly areas: DOMRectReadOnly[] = [];
  private readonly note = (event: Event): void => {
    if (event instanceof ContentMovedEvent)
      this.areas.push(event.area);
  };

  public constructor(element: HTMLElement) {
    this.element = element;
    element.addEventListener("nol-content-moved", this.note);
    onTestFinished(() => this.element.removeEventListener("nol-content-moved", this.note));
  }

  public get count(): number {
    return this.areas.length;
  }

  public get last(): DOMRectReadOnly | undefined {
    return this.areas.at(-1);
  }

  public lastEdges(): ContentAreaEdges | null {
    const area = this.areas.at(-1);

    return Object.isUndefined(area) ? null : new ContentAreaEdges(area);
  }

  // How far above a top each area reported since a count ends.
  public gapsAbove(top: number, start: number): readonly number[] {
    return this.areas.slice(start).map(t => top - t.bottom);
  }
}
