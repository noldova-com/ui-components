/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, inject } from "@angular/core";

import { MenuNoteResources } from "./menu-note.resources.js";

@Component({
  selector: "nol-menu-note",
  templateUrl: "./menu-note.component.html",
  styleUrl: "./menu-note.component.css",
  host: {
    "aria-hidden": "true"
  }
})
export class MenuNoteComponent {
  private static count: number = 0;

  public constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.id = `${MenuNoteResources.menuNoteIdPrefix}${MenuNoteComponent.count++}`;
  }
}
