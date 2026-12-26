/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";

import { TabComponent } from "../../src/app/components/tab/tab.component";
import type { IconName } from "../../src/app/models/icon-name";
import type { TabMarker } from "../../src/app/models/tab-marker";
import type { TabStatus } from "../../src/app/models/tab-status";

@Component({
  imports: [TabComponent],
  template: `
    <div role="tablist">
      <nol-tab [label]="label()" [icon]="icon()" [selected]="selected()" [working]="working()" [waiting]="waiting()" [closable]="closable()" [badge]="badge()"
        [image]="image()" [imageGlyph]="imageGlyph()" [status]="status()"
        [leadingSpinner]="leadingSpinner()" [workDot]="workDot()" [note]="note()" [dimmed]="dimmed()" [marker]="marker()" [underline]="underline()" />
      <nol-tab label="Plain" />
    </div>
  `
})
export class TabLeadingHostComponent {
  public readonly label: WritableSignal<string> = signal("Plans and pricing");
  public readonly icon: WritableSignal<IconName | undefined> = signal<IconName | undefined>(undefined);
  public readonly selected: WritableSignal<boolean> = signal(false);
  public readonly working: WritableSignal<boolean> = signal(false);
  public readonly waiting: WritableSignal<boolean> = signal(false);
  public readonly closable: WritableSignal<boolean> = signal(true);
  public readonly badge: WritableSignal<string | null> = signal<string | null>(null);
  public readonly image: WritableSignal<string | null> = signal<string | null>(null);
  public readonly imageGlyph: WritableSignal<IconName | null> = signal<IconName | null>(null);
  public readonly status: WritableSignal<TabStatus | null> = signal<TabStatus | null>(null);
  public readonly leadingSpinner: WritableSignal<boolean> = signal(false);
  public readonly workDot: WritableSignal<boolean> = signal(false);
  public readonly note: WritableSignal<string | null> = signal<string | null>(null);
  public readonly dimmed: WritableSignal<string | null> = signal<string | null>(null);
  public readonly marker: WritableSignal<TabMarker | null> = signal<TabMarker | null>(null);
  public readonly underline: WritableSignal<string | null> = signal<string | null>(null);
}
