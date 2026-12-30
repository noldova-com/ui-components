/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */
import type { DialogRef } from "@angular/cdk/dialog";
import { Component, Injectable, inject, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import "@noldova/context.core";

import { AddressBarComponent } from "../../../src/app/components/address-bar/address-bar.component";
import { ButtonComponent } from "../../../src/app/components/button/button.component";
import { DialogComponent } from "../../../src/app/components/dialog/dialog.component";
import { MentionFieldDirective } from "../../../src/app/components/mention-field/mention-field.directive";
import { TabComponent } from "../../../src/app/components/tab/tab.component";
import { VirtualListComponent } from "../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListKind } from "../../../src/app/enums/virtual-list-kind";
import { AddressSegment } from "../../../src/app/models/address-segment";
import { ArrayVirtualListSource } from "../../../src/app/models/array-virtual-list-source";
import { MentionCandidate } from "../../../src/app/models/mention-candidate";
import { DialogService } from "../../../src/app/services/dialog.service";
import { provideOverlayLayer } from "../../../src/app/services/provide-overlay-layer";
import { AppearanceFixture } from "../../../src/testing/services/appearance-fixture";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";
import { VirtualListSourceFixture } from "../../fixtures/virtual-list-source.fixture";

@Injectable({ providedIn: "root" })
class ControlsFixture {
  public readonly note = signal("new");
  public readonly text = signal("Hi [@Chat](mention:agent%207)");
  public readonly isRenamed = signal(false);
  public readonly canEdit = signal(true);
  public readonly source: VirtualListSourceFixture = new VirtualListSourceFixture(200, 30);
  public closed: number = 0;
}

@Component({
  imports: [AddressBarComponent, ButtonComponent, DialogComponent, MentionFieldDirective, TabComponent, VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-dialog title="Send the notes" (dismissed)="controls.closed = controls.closed + 1">
      <textarea aria-label="Message" [nolMentionField]="candidates" [(nolMentionValue)]="controls.text"></textarea>
      <div role="tablist"><nol-tab label="Notes" [editing]="controls.isRenamed()" /></div>
      <nol-address-bar label="Location" [segments]="segments" path="D:\\Notes" [childrenOf]="childrenOf" [canEdit]="controls.canEdit()" [keepsFocus]="true" />
      <nol-virtual-list class="messages" label="Messages" style="display: block; width: 20rem; height: 120px;" [kind]="feed" [source]="messages">
        <ng-template [nolVirtualRow]="messages" let-item let-labelId="labelId"><div [id]="labelId">{{ item }} {{ controls.note() }} <button type="button" class="reply">Reply</button></div></ng-template>
      </nol-virtual-list>
      <nol-virtual-list class="files" label="Files" style="display: block; width: 20rem; height: 120px;" [source]="controls.source">
        <ng-template [nolVirtualRow]="controls.source" let-item>{{ item }}</ng-template>
      </nol-virtual-list>
      <button type="button" nol-button nolDialogAction="main" class="send" [busy]="true">Send</button>
    </nol-dialog>
  `
})
class ControlsDialogComponent {
  protected readonly controls: ControlsFixture = inject(ControlsFixture);
  protected readonly feed: VirtualListKind = VirtualListKind.Feed;
  protected readonly candidates: readonly MentionCandidate[] = [new MentionCandidate("agent 7", "Chat")];
  protected readonly segments: readonly AddressSegment[] = [new AddressSegment("D:", "D:\\"), new AddressSegment("Notes", "D:\\Notes")];
  protected readonly childrenOf = (): Promise<readonly AddressSegment[]> => Promise.resolve([]);
  protected readonly messages: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 10 }, (_, t) => `Message ${t}`), t => t, 30);
  public readonly bar = viewChild.required(AddressBarComponent);
}

@Component({ template: `<button type="button">Open</button>` })
class ControlsHostComponent {
}

describe("The kit's controls in a dialog in the app's layer", () => {
  let fixture: ComponentFixture<ControlsHostComponent>;
  let controls: ControlsFixture;
  let layer: FrameOverlayLayerFixture;
  let view: Window & typeof globalThis;
  let dialog: DialogRef<unknown, ControlsDialogComponent>;

  beforeEach(async () => {
    AppearanceFixture.apply();
    layer = new FrameOverlayLayerFixture();
    view = layer.document.defaultView as Window & typeof globalThis;
    TestBed.configureTestingModule({ providers: [provideOverlayLayer(() => layer)] });
    fixture = TestBed.createComponent(ControlsHostComponent);
    controls = TestBed.inject(ControlsFixture);
    await layer.readyAsync();
    layer.cover();
    await settledAsync();
    dialog = TestBed.inject(DialogService).open(ControlsDialogComponent);
    await settledAsync();
  });

  afterEach(async () => {
    dialog.close();
    await settledAsync();
    fixture.destroy();
    AppearanceFixture.reset();
  });

  async function settledAsync(): Promise<void> {
    for (let pass = 0; pass < 2; pass++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    await fixture.whenStable();
  }

  function part(selector: string): HTMLElement {
    const found = layer.document.querySelector<HTMLElement>(selector);
    if (Object.isNull(found))
      throw new Error(`No ${selector} is in the layer.`);
    return found;
  }

  function isFocusIn(selector: string): boolean {
    return part(selector).contains(layer.document.activeElement);
  }

  it("lets Tab and Escape through on a busy button, and still keeps Enter and Space", async () => {
    part(".send").focus();
    const isTaken = ["Enter", " ", "Tab", "Escape"].map(t => !part(".send").dispatchEvent(new view.KeyboardEvent("keydown", { key: t, bubbles: true, cancelable: true })));
    const closed = controls.closed;
    part(".send").focus();
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");

    expect([isTaken.slice(0, 3), closed, layer.document.activeElement === part(".send")]).toEqual([[true, true, false], 1, false]);
  });

  it("brings a mention's chip back with undo", async () => {
    const field = part("textarea") as HTMLTextAreaElement;
    const seen = [field.value];
    for (const [value, inputType] of [["Hi ", "deleteContentBackward"], ["Hi @Chat", "historyUndo"]] as const) {
      field.value = value;
      field.dispatchEvent(new view.InputEvent("input", { inputType, bubbles: true }));
      await settledAsync();
      seen.push(controls.text());
    }

    expect(seen).toEqual(["Hi @Chat", "Hi ", "Hi [@Chat](mention:agent%207)"]);
  });

  it("leaves the focus on a control in a list's row as the list renders again", async () => {
    part(".messages .reply").focus();
    controls.note.set("read");
    await settledAsync();

    expect([layer.document.activeElement?.className, part(".messages").textContent.includes("read")]).toEqual(["reply", true]);
  });

  it("ends a press on a list with its release in the layer", () => {
    const viewport = part(".messages .nol-virtual-list-viewport");
    for (const type of ["pointerdown", "pointerup"])
      viewport.dispatchEvent(new view.PointerEvent(type, { bubbles: true, pointerType: "mouse" }));
    viewport.focus();
    fixture.detectChanges();

    expect([layer.document.activeElement === viewport, viewport.classList.contains("nol-virtual-list-pointer-focus")]).toEqual([true, false]);
  });

  it("moves the focus into a list when Retry is chosen from the keyboard, and back to Retry when the read fails again", async () => {
    await controls.source.readAt(0).refuseAsync(new Error("The store went away."));
    await settledAsync();
    part(".files nol-field-message button, .files button").focus();
    await userEvent.keyboard("{Enter}");
    await settledAsync();
    const inList = [isFocusIn(".files"), layer.document.activeElement?.tagName === "BUTTON"];
    await controls.source.readAt(controls.source.reads.length - 1).refuseAsync(new Error("The store went away again."));
    await settledAsync();

    expect([inList, layer.document.activeElement?.textContent.trim()]).toEqual([[true, false], "Retry"]);
  });

  it("gives the focus back to a tab once its new name is kept", async () => {
    controls.isRenamed.set(true);
    await settledAsync();
    const edited = layer.document.activeElement?.tagName;
    controls.isRenamed.set(false);
    await settledAsync();

    expect([edited, layer.document.activeElement === part("nol-tab")]).toEqual(["INPUT", true]);
  });

  it("keeps the focus in an address bar whose edit the app ends", async () => {
    dialog.componentInstance?.bar().edit();
    await settledAsync();
    const edited = layer.document.activeElement?.tagName;
    controls.canEdit.set(false);
    await settledAsync();

    expect([edited, isFocusIn("nol-address-bar"), layer.document.activeElement?.tagName]).toEqual(["INPUT", true, "BUTTON"]);
  });
});
