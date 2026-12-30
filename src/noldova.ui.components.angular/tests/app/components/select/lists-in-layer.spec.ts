/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ApplicationRef, Component, EnvironmentInjector, createComponent, createEnvironmentInjector, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import "@noldova/context.core";

import { AddressBarComponent } from "../../../../src/app/components/address-bar/address-bar.component";
import { MentionFieldDirective } from "../../../../src/app/components/mention-field/mention-field.directive";
import { SelectComponent } from "../../../../src/app/components/select/select.component";
import { AddressSegment } from "../../../../src/app/models/address-segment";
import { MentionCandidate } from "../../../../src/app/models/mention-candidate";
import { ResizeTokens } from "../../../../src/app/models/resize-tokens";
import { SelectOption } from "../../../../src/app/models/select-option";
import { Announcer } from "../../../../src/app/services/announcer";
import { provideOverlayLayer } from "../../../../src/app/services/provide-overlay-layer";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { FrameOverlayLayerFixture } from "../../../fixtures/frame-overlay-layer.fixture";
import { LayerPressFixture } from "../../../fixtures/layer-press.fixture";
import { TwoWindowsFixture } from "../../../fixtures/two-windows.fixture";
import { WindowResizeObserversFixture } from "../../../fixtures/window-resize-observers.fixture";

@Component({
  imports: [AddressBarComponent, MentionFieldDirective, SelectComponent],
  template: `
    <nol-select style="position: fixed; top: 40px; left: 40px;" label="Size" [options]="options" [value]="value()" [disabled]="isDisabled()" (valueChange)="value.set($event)" />
    <nol-address-bar style="position: fixed; top: 100px; left: 40px; width: 30rem;" label="Location" [segments]="segments" path="/home/notes" [history]="history"
      [childrenOf]="childrenOf" (navigated)="visited.push($event)" />
    <div style="position: fixed; top: 320px; left: 40px;"><textarea [nolMentionField]="people" nolMentionFieldLabel="Mentions" (nolMentioned)="mentioned.push($event.name)"></textarea></div>
  `
})
class LayerListHostComponent {
  public readonly options: readonly SelectOption[] = [new SelectOption("small", "Small"), new SelectOption("large", "Large"), new SelectOption("huge", "Huge", null, true)];
  public readonly value = signal("small");
  public readonly isDisabled = signal(false);
  public readonly segments: readonly AddressSegment[] = [new AddressSegment("home", "/home"), new AddressSegment("notes", "/home/notes")];
  public readonly history: readonly string[] = ["/home/mail", "/home/music"];
  public readonly people: readonly MentionCandidate[] = [new MentionCandidate("1", "Alma"), new MentionCandidate("2", "Alan")];
  public readonly visited: string[] = [];
  public readonly mentioned: string[] = [];
  public readonly childrenOf: (path: string) => Promise<readonly AddressSegment[]> = path => Promise.resolve([new AddressSegment("mail", `${path}/mail`)]);
}

describe("Lists in the app's layer", () => {
  let fixture: ComponentFixture<LayerListHostComponent>;
  let host: LayerListHostComponent;
  let layer: FrameOverlayLayerFixture;
  let observers: WindowResizeObserversFixture;
  let announced: string[];

  beforeEach(async () => {
    AppearanceFixture.apply();
    layer = new FrameOverlayLayerFixture();
    observers = new WindowResizeObserversFixture();
    TestBed.configureTestingModule({ providers: [provideOverlayLayer(() => layer), { provide: ResizeTokens.observers, useValue: observers }] });
    announced = [];
    vi.spyOn(TestBed.inject(Announcer), "announce").mockImplementation(message => void announced.push(message));
    fixture = TestBed.createComponent(LayerListHostComponent);
    host = fixture.componentInstance;
    await layer.readyAsync();
    layer.cover();
    await settledAsync();
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
    AppearanceFixture.reset();
  });

  async function settledAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise(resolve => requestAnimationFrame(resolve));
  }

  function selectButton(): HTMLButtonElement {
    return DomFixture.oneOf(DomFixture.host(fixture), "nol-select button", HTMLButtonElement);
  }

  function optionsInLayer(): readonly HTMLElement[] {
    return [...layer.document.querySelectorAll<HTMLElement>("[role=option]")];
  }

  function option(text: string): HTMLElement {
    const found = optionsInLayer().find(t => t.textContent.includes(text));
    if (Object.isUndefined(found))
      throw new Error(`No ${text} option is in the layer.`);
    return found;
  }

  // In a view above the page a press takes the keyboard from the page's field before the row hears of it.
  function pressTakingKeyboard(field: Element | null, row: HTMLElement): void {
    if (Object.isNull(field))
      throw new Error("No field has the focus.");
    new TwoWindowsFixture(document, layer.document).give(layer.document);
    TwoWindowsFixture.lose(field);
    LayerPressFixture.press(row);
  }

  it("shows a select's list in the layer, with its keys, and gives the focus back", async () => {
    selectButton().click();
    await settledAsync();
    expect([layer.open.map(t => t.takesFocus), layer.document.activeElement?.getAttribute("role")]).toEqual([[true], "listbox"]);
    expect(observers.documents.filter(t => t === layer.document).length).toBe(2);

    await userEvent.keyboard("{ArrowDown}{Enter}");
    await settledAsync();
    expect([host.value(), layer.open.length, document.activeElement]).toEqual(["large", 0, selectButton()]);

    selectButton().click();
    await settledAsync();
    await userEvent.keyboard("{Escape}");
    await settledAsync();
    expect([host.value(), layer.open.length, document.activeElement]).toEqual(["large", 0, selectButton()]);
  });

  it("chooses a select's option from a press, and closes it from one beside the list", async () => {
    selectButton().click();
    await settledAsync();
    LayerPressFixture.press(option("Large"));
    await settledAsync();
    expect([host.value(), layer.open.length]).toEqual(["large", 0]);

    selectButton().click();
    await settledAsync();
    LayerPressFixture.press(layer.document.body);
    await settledAsync();
    expect(layer.open.length).toBe(0);
  });

  it("leaves the active option as it is on a press on a mark in a turned off one", async () => {
    selectButton().click();
    await settledAsync();
    const mark = option("Huge").appendChild(layer.document.createElement("i"));
    LayerPressFixture.press(mark);
    await settledAsync();

    expect([host.value(), layer.open.length, optionsInLayer().map(t => t.classList.contains("cdk-option-active"))]).toEqual(["small", 1, [true, false, false]]);
  });

  it("returns the focus from a select's list in the layer when the select turns off", async () => {
    selectButton().click();
    await settledAsync();
    host.isDisabled.set(true);
    await settledAsync();

    expect([layer.open.length, document.activeElement]).toEqual([0, selectButton()]);
  });

  it("shows the address bar's list in the layer while the typing stays in the page, and tells the marked row", async () => {
    DomFixture.oneOf(DomFixture.host(fixture), ".nol-address-bar-history", HTMLButtonElement).click();
    await settledAsync();
    expect([layer.open.map(t => t.takesFocus), document.activeElement?.tagName, optionsInLayer().length]).toEqual([[false], "INPUT", 2]);

    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await settledAsync();
    expect(announced.at(-1)).toContain("/home/music");

    pressTakingKeyboard(document.activeElement, option("/home/mail"));
    await settledAsync();
    expect([host.visited, optionsInLayer().length]).toEqual([["/home/mail"], 0]);
  });

  it("keeps the focus in a folder's menu in the layer as its rows arrive", async () => {
    const chevron = DomFixture.oneOf(DomFixture.host(fixture), ".nol-address-bar-chevron", HTMLButtonElement);
    chevron.focus();
    chevron.click();
    await settledAsync();

    expect([layer.open.length, layer.document.activeElement?.textContent.includes("mail")]).toEqual([1, true]);
  });

  it("shows the mention list in the layer, tells the marked row, and takes a person from a press", async () => {
    const field = DomFixture.oneOf(DomFixture.host(fixture), "textarea", HTMLTextAreaElement);
    field.focus();
    await userEvent.keyboard("@al");
    await settledAsync();
    expect([layer.open.map(t => t.takesFocus), document.activeElement === field, optionsInLayer().length]).toEqual([[false], true, 2]);
    expect(announced.some(t => t.startsWith("Alma"))).toBe(true);

    await userEvent.keyboard("{ArrowDown}");
    await settledAsync();
    expect(announced.at(-1)).toContain("Alan");

    pressTakingKeyboard(field, option("Alma"));
    await settledAsync();
    expect([host.mentioned, layer.open.length, document.activeElement === field]).toEqual([["Alma"], 0, true]);
  });

  it("measures the mention list's avatars from the window they stand in, on the way to the layer and back, without an observer loop", async () => {
    const loops: string[] = [];
    const listen = (event: ErrorEvent): void => {
      loops.push(event.message);
      event.preventDefault();
    };
    const windows = [window, layer.frame.contentWindow].filter(t => !Object.isNull(t));
    windows.forEach(t => t.addEventListener("error", listen));
    try {
      const field = DomFixture.oneOf(DomFixture.host(fixture), "textarea", HTMLTextAreaElement);
      field.focus();
      await userEvent.keyboard("@al");
      await settledAsync();
      await settledAsync();
      const [row] = optionsInLayer();
      const avatar = DomFixture.oneOf(option("Alma"), "nol-avatar", HTMLElement);
      expect([row?.ownerDocument === layer.document, observers.documentsWatching(avatar).map(t => t === layer.document), loops]).toEqual([true, [true], []]);

      layer.areas.set([]);
      await settledAsync();
      await settledAsync();
      expect([avatar.ownerDocument === document, observers.documentsWatching(avatar).map(t => t === document), loops]).toEqual([true, [true], []]);
    }
    finally {
      windows.forEach(t => t.removeEventListener("error", listen));
    }
  });
});

describe("Lists in a layer that is provided below the root", () => {
  afterEach(() => AppearanceFixture.reset());

  it("measures an open mention list's avatars from the window they stand in, on its way to the layer and back", async () => {
    AppearanceFixture.apply();
    const layer = new FrameOverlayLayerFixture();
    const observers = new WindowResizeObserversFixture();
    TestBed.configureTestingModule({ providers: [{ provide: ResizeTokens.observers, useValue: observers }] });
    const route = createEnvironmentInjector([provideOverlayLayer(() => layer)], TestBed.inject(EnvironmentInjector));
    const app = TestBed.inject(ApplicationRef);
    const host = document.createElement("div");
    document.body.append(host);
    const shown = createComponent(LayerListHostComponent, { environmentInjector: route, hostElement: host });
    app.attachView(shown.hostView);
    const settledAsync = async (): Promise<void> => {
      app.tick();
      await app.whenStable();
      await new Promise(resolve => requestAnimationFrame(resolve));
    };
    try {
      await layer.readyAsync();
      await settledAsync();
      DomFixture.oneOf(host, "textarea", HTMLTextAreaElement).focus();
      await userEvent.keyboard("@al");
      await settledAsync();
      const avatar = DomFixture.oneOf(document.body, ".cdk-overlay-container [role=option] nol-avatar", HTMLElement);
      const parts = [avatar, ...avatar.querySelectorAll("span")].filter(t => observers.documentsWatching(t).length > 0);
      const places = (): readonly string[] => parts.map(t => observers.documentsWatching(t).map(u => u === layer.document ? "layer" : "page").join());
      const seen = [places()];

      layer.cover();
      await settledAsync();
      seen.push(places());
      layer.areas.set([]);
      await settledAsync();
      seen.push(places());

      expect(seen).toEqual([["page", "page"], ["layer", "layer"], ["page", "page"]]);
    }
    finally {
      shown.destroy();
      route.destroy();
      host.remove();
    }
  });
});
