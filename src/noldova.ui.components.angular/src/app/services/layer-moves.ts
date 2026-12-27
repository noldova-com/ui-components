/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Injectable } from "@angular/core";
import { type Observable, Subject } from "rxjs";

// Tells what has just moved into another document, whose window lays it out from now on. It is one for the page, so whoever watches hears of every
// layer, also of one that is provided below the root.
@Injectable({ providedIn: "root" })
export class LayerMoves {
  private readonly movedValue: Subject<Element> = new Subject<Element>();

  public get moved(): Observable<Element> {
    return this.movedValue;
  }

  public tell(moved: Element): void {
    this.movedValue.next(moved);
  }
}
