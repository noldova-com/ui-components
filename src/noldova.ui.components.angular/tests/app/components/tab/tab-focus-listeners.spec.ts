/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { ContextMenuTriggerDirective } from "../../../../src/app/components/menu/context-menu-trigger.directive";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { TabComponent } from "../../../../src/app/components/tab/tab.component";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [ContextMenuTriggerDirective, MenuComponent, MenuItemComponent, TabComponent],
  template: `
    <div role="tablist">
      <nol-tab [label]="label()" [editing]="editing()" (labelKept)="kept.push($event)" />
    </div>
    <span [nolContextMenuTriggerFor]="fieldMenu"></span>
    <ng-template #fieldMenu>
      <nol-menu class="field-menu">
        <button nol-menu-item label="Cut"></button>
        <button nol-menu-item label="Copy"></button>
      </nol-menu>
    </ng-template>
  `
})
class TabFocusHostComponent {
  public readonly fieldMenu = viewChild.required(ContextMenuTriggerDirective);
  public readonly label = signal("Readme");
  public readonly editing = signal(false);
  public readonly kept: string[] = [];
}

class ListenerCall {
  public readonly kind: string;
  public readonly listener: unknown;

  public constructor(kind: string, listener: unknown) {
    this.kind = kind;
    this.listener = listener;
  }
}

describe("TabComponent's focus listeners on the document", () => {
  let fixture: ComponentFixture<TabFocusHostComponent>;
  let host: TabFocusHostComponent;

  beforeEach(() => {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(TabFocusHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => AppearanceFixture.reset());

  function field(): HTMLInputElement | null {
    return DomFixture.one(DomFixture.host(fixture), "nol-tab").querySelector<HTMLInputElement>("input.nol-tab-field");
  }

  async function startEditingAsync(): Promise<HTMLInputElement> {
    host.editing.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const shown = field();
    expect(shown).not.toBeNull();
    return shown ?? document.createElement("input");
  }

  function stopEditing(): void {
    host.editing.set(false);
    fixture.detectChanges();
  }

  async function openFieldMenuAsync(shown: HTMLInputElement): Promise<void> {
    const box = shown.getBoundingClientRect();
    host.fieldMenu().openAtPointer(new MouseEvent("contextmenu", { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2, bubbles: true, cancelable: true }), shown);
    await expect.poll(() => document.activeElement?.closest(".field-menu") ?? null).not.toBeNull();
  }

  function watchFocusListeners(): () => readonly string[] {
    const calls: ListenerCall[] = [];
    let listener: unknown = null;
    const added = vi.spyOn(document, "addEventListener");
    const removed = vi.spyOn(document, "removeEventListener");
    added.mockImplementation(function (this: Document, ...call: Parameters<Document["addEventListener"]>) {
      if (call[0] === "focusin") {
        listener ??= call[1];
        calls.push(new ListenerCall("added", call[1]));
      }
      EventTarget.prototype.addEventListener.apply(this, call);
    });
    removed.mockImplementation(function (this: Document, ...call: Parameters<Document["removeEventListener"]>) {
      if (call[0] === "focusin")
        calls.push(new ListenerCall("removed", call[1]));
      EventTarget.prototype.removeEventListener.apply(this, call);
    });
    return () => {
      const result = calls.map(t => `${t.kind}${t.listener === listener ? String.empty : " another"}`);
      calls.length = 0;
      return result;
    };
  }

  it("listens for the focus on the document only from its field's blur into a menu opened on it until the focus leaves that menu", async () => {
    const outside = document.body.appendChild(document.createElement("button"));
    try {
      const shown = await startEditingAsync();
      const taken = watchFocusListeners();

      await openFieldMenuAsync(shown);
      const inMenu = taken();
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.activeElement).toBe(shown);
      const back = taken();
      outside.focus();

      expect(inMenu).toEqual(["added"]);
      expect(back.at(-1)).toBe("removed");
      expect(back.filter(t => t === "added")).toEqual([]);
      expect(taken()).toEqual([]);
    }
    finally {
      vi.restoreAllMocks();
      host.fieldMenu().close();
      outside.remove();
    }
  });

  it("stops listening for the focus on the document when editing ends or the tab goes while the focus is in a menu opened on its field", async () => {
    try {
      const taken = watchFocusListeners();
      await openFieldMenuAsync(await startEditingAsync());
      const opened = taken();
      stopEditing();
      await fixture.whenStable();
      const ended = taken();
      host.fieldMenu().close();
      await openFieldMenuAsync(await startEditingAsync());
      taken();
      fixture.destroy();
      const gone = taken();

      expect(opened.at(-1)).toBe("added");
      expect(ended).toContain("removed");
      expect(ended).not.toContain("added");
      expect(gone).toContain("removed");
      expect(host.kept).toEqual([]);
    }
    finally {
      vi.restoreAllMocks();
    }
  });
});
