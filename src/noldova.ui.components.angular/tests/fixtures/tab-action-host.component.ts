/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { IconButtonComponent } from "../../src/app/components/icon-button/icon-button.component";
import { TabComponent } from "../../src/app/components/tab/tab.component";

@Component({
  imports: [IconButtonComponent, TabComponent],
  template: `
    <button type="button" class="plain" nol-icon-button icon="more_vert" label="More"></button>
    <button type="button" class="action" nol-icon-button icon="more_vert" label="More" [tabAction]="true"></button>
    <button type="button" class="filled" nol-icon-button icon="send" label="Send" [tabAction]="true" [filled]="true"></button>
    <button type="button" class="overlay" nol-icon-button icon="close" label="Remove" [tabAction]="true" [overlay]="true"></button>
    <button type="button" class="tall" nol-icon-button icon="more_vert" label="More" [tabAction]="true" [buttonHeight]="true"></button>
    <button type="button" class="overlay-tall" nol-icon-button icon="zoom_in" label="Zoom in" [tabAction]="true" [overlay]="true" [buttonHeight]="true"></button>
    <div data-nol-tab-shape="pill"><nol-tab label="notes.md" [selected]="true" /></div>
    <div class="strip"><button type="button" class="compact" nol-icon-button icon="add" label="Stage" [tabAction]="true" [compact]="true"></button><button type="button"
      class="compact-next" nol-icon-button icon="undo" label="Revert" [tabAction]="true" [compact]="true"></button></div>
    <button type="button" class="compact-plain" nol-icon-button icon="more_vert" label="More" [compact]="true"></button>
    <button type="button" class="compact-filled" nol-icon-button icon="send" label="Send" [tabAction]="true" [compact]="true" [filled]="true"></button>
  `,
  styles: [".strip { display: flex; gap: 0.25rem; }"]
})
export class TabActionHostComponent {}
