/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Type, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { onTestFinished } from "vitest";

import { AvatarComponent } from "../../src/app/components/avatar/avatar.component";
import { ChipComponent } from "../../src/app/components/chip/chip.component";
import { ChoiceRowComponent } from "../../src/app/components/choice-row/choice-row.component";
import { GalleryAddressBarComponent } from "../../src/app/components/gallery/gallery-address-bar.component";
import { GalleryButtonComponent } from "../../src/app/components/gallery/gallery-button.component";
import { GalleryCanvasComponent } from "../../src/app/components/gallery/gallery-canvas.component";
import { GalleryChoicePillsComponent } from "../../src/app/components/gallery/gallery-choice-pills.component";
import { GalleryChoiceRowComponent } from "../../src/app/components/gallery/gallery-choice-row.component";
import { GalleryCodeBlockComponent } from "../../src/app/components/gallery/gallery-code-block.component";
import { GalleryCompletionListComponent } from "../../src/app/components/gallery/gallery-completion-list.component";
import { GalleryDiffViewComponent } from "../../src/app/components/gallery/gallery-diff-view.component";
import { GalleryGroupHeaderComponent } from "../../src/app/components/gallery/gallery-group-header.component";
import { GalleryLinkReferenceChipComponent } from "../../src/app/components/gallery/gallery-link-reference-chip.component";
import { GalleryMentionFieldComponent } from "../../src/app/components/gallery/gallery-mention-field.component";
import { GalleryMenuComponent } from "../../src/app/components/gallery/gallery-menu.component";
import { GalleryQuickInputComponent } from "../../src/app/components/gallery/gallery-quick-input.component";
import { GallerySectionHeaderComponent } from "../../src/app/components/gallery/gallery-section-header.component";
import { GallerySelectComponent } from "../../src/app/components/gallery/gallery-select.component";
import { GalleryTabComponent } from "../../src/app/components/gallery/gallery-tab.component";
import { GalleryTextFieldComponent } from "../../src/app/components/gallery/gallery-text-field.component";
import { GalleryToolCallComponent } from "../../src/app/components/gallery/gallery-tool-call.component";
import { GalleryTreeComponent } from "../../src/app/components/gallery/gallery-tree.component";
import { GalleryVirtualListComponent } from "../../src/app/components/gallery/gallery-virtual-list.component";
import { IconButtonComponent } from "../../src/app/components/icon-button/icon-button.component";
import { MenuComponent } from "../../src/app/components/menu/menu.component";
import { MenuItemActionDirective } from "../../src/app/components/menu/menu-item-action.directive";
import { MenuItemRowComponent } from "../../src/app/components/menu/menu-item-row.component";
import { MenuItemComponent } from "../../src/app/components/menu/menu-item.component";
import { RadioGroupComponent } from "../../src/app/components/radio/radio-group.component";
import { SpinnerComponent } from "../../src/app/components/spinner/spinner.component";
import { ToolCallComponent } from "../../src/app/components/tool-call/tool-call.component";
import { TreeComponent } from "../../src/app/components/tree/tree.component";
import { VirtualListComponent } from "../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../src/app/components/virtual-list/virtual-row.directive";
import { AvatarSize } from "../../src/app/enums/avatar-size";
import { ChipKind } from "../../src/app/enums/chip-kind";
import { ChoiceRowType } from "../../src/app/enums/choice-row-type";
import { ThemeMode } from "../../src/app/enums/theme-mode";
import { ToolCallKind } from "../../src/app/enums/tool-call-kind";
import { ToolCallStatus } from "../../src/app/enums/tool-call-status";
import { ArrayVirtualListSource } from "../../src/app/models/array-virtual-list-source";
import { DefaultTheme } from "../../src/app/models/default-theme";
import { ToolCall } from "../../src/app/models/tool-call";
import { TreeNode } from "../../src/app/models/tree.node";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../fixtures/dom-change.fixture";
import { DomFixture } from "../fixtures/dom.fixture";
import { GalleryFixture } from "../fixtures/gallery.fixture";

// The top, the bottom and the corner radius of a row's background, which a row draws itself or in its ::before.
class RowFill {
  public readonly top: number;
  public readonly bottom: number;
  public readonly radius: number;

  private constructor(top: number, bottom: number, radius: number) {
    this.top = top;
    this.bottom = bottom;
    this.radius = radius;
  }

  public get height(): number {
    return this.bottom - this.top;
  }

  public static of(row: Element, pseudo: string | null): RowFill {
    const box = row.getBoundingClientRect();
    const style = getComputedStyle(row, pseudo);
    const radius = Number.parseFloat(style.borderTopLeftRadius);
    if (Object.isNull(pseudo))
      return new RowFill(box.top, box.bottom, radius);
    const top = box.top + Number.parseFloat(style.top);
    return new RowFill(top, top + Number.parseFloat(style.height), radius);
  }
}

// A panel text size and the scale a part of the window gives it, such as a chat with its own message text size. The settings allow 12 to 18
// pixels for each.
class TextSize {
  private static readonly POINTER_TARGET: number = 24;

  public readonly panel: number;
  public readonly message: number;
  public readonly scale: number;

  public constructor(panel: number, message: number) {
    this.panel = panel;
    this.message = message;
    this.scale = message / panel;
  }

  // The height of a row, which grows with its text and is never lower than the pointer target, at the root and in the part.
  public get height(): number {
    return Math.max(TextSize.POINTER_TARGET, Math.max(TextSize.POINTER_TARGET, AppearanceFixture.toPixels(1.5, this.panel)) * this.scale);
  }

  public toPixels(rem: number): number {
    return AppearanceFixture.toPixels(rem, this.panel) * this.scale;
  }

  public toString(): string {
    return `panel text of ${String(this.panel)} px, message text of ${String(this.message)} px`;
  }
}

class RowPair {
  public readonly upper: HTMLElement;
  public readonly lower: HTMLElement;

  public constructor(upper: HTMLElement, lower: HTMLElement) {
    this.upper = upper;
    this.lower = lower;
  }
}

class RowPart {
  public readonly name: string;
  public readonly gallery: Type<unknown>;
  public readonly selector: string;
  public readonly pseudo: string | null;
  public readonly opener: string | null;

  public constructor(name: string, gallery: Type<unknown>, selector: string, pseudo: string | null = null, opener: string | null = null) {
    this.name = name;
    this.gallery = gallery;
    this.selector = selector;
    this.pseudo = pseudo;
    this.opener = opener;
  }
}

@Component({
  imports: [IconButtonComponent, TreeComponent, VirtualListComponent, VirtualRowDirective],
  template: `
    <div class="long-rows" style="width: 9rem">
      <nol-tree label="Folders" [nodes]="nodes" />
      <nol-virtual-list label="Files" style="height: 20rem" [source]="items">
        <ng-template [nolVirtualRow]="items" let-item>
          <span class="material-symbols-rounded" aria-hidden="true">description</span>
          <span class="long-text">{{ item }}</span>
          <button type="button" nol-icon-button icon="close" label="Remove"></button>
        </ng-template>
      </nol-virtual-list>
    </div>`
})
class LongRowsHostComponent {
  private static readonly TEXT: string = "Quarterly planning notes and their attachments";

  protected readonly nodes: readonly TreeNode[] = [new TreeNode("long", LongRowsHostComponent.TEXT, "folder", [new TreeNode("inner", "Inner")])];
  protected readonly items: ArrayVirtualListSource<string> = new ArrayVirtualListSource<string>([LongRowsHostComponent.TEXT], t => t, 60);
}

@Component({
  imports: [AvatarComponent, ChipComponent, IconButtonComponent, VirtualListComponent, VirtualRowDirective],
  template: `
    <div style="width: calc(12rem * var(--nol-type-scale))">
      <nol-virtual-list label="Files" style="height: 40rem" [source]="items">
        <ng-template [nolVirtualRow]="items" let-item>
          <span class="long-text" style="flex: 1 1 0">{{ item }}</span>
          @switch (part()) {
            @case ("badge") { <nol-chip class="beside" [kind]="kind" [count]="2" /> }
            @case ("small badge") { <nol-chip class="beside" [small]="true" [kind]="kind" [count]="2" /> }
            @case ("small avatar") { <nol-avatar class="beside" name="Astra" [size]="avatarSizes.Small" [decorative]="true" /> }
            @case ("icon button avatar") { <nol-avatar class="beside" name="Astra" [size]="avatarSizes.IconButton" [decorative]="true" /> }
            @case ("byline avatar") { <nol-avatar class="beside" name="Astra" [size]="avatarSizes.Byline" [decorative]="true" /> }
            @case ("icon avatar") { <nol-avatar class="beside" name="Astra" [size]="avatarSizes.Icon" [decorative]="true" /> }
            @case ("icon button in an element") {
              <span><button type="button" nol-icon-button icon="close" label="Remove"></button></span>
            }
            @case ("icon button in a flex element") {
              <span style="display: flex"><button type="button" nol-icon-button icon="close" label="Remove"></button></span>
            }
          }
        </ng-template>
      </nol-virtual-list>
    </div>`
})
class OptionPartsHostComponent {
  public readonly part: WritableSignal<string> = signal("badge");

  protected readonly avatarSizes: typeof AvatarSize = AvatarSize;
  protected readonly kind: ChipKind = ChipKind.Added;
  protected readonly items: ArrayVirtualListSource<string> = new ArrayVirtualListSource<string>(["Notes", "Quarterly planning notes and their attachments"], t => t, 60);
}

@Component({
  imports: [AvatarComponent, MenuComponent, MenuItemComponent, SpinnerComponent],
  template: `
    <nol-menu label="Tabs">
      <button nol-menu-item icon="description" label="Notes"></button>
      <button nol-menu-item label="Plans"><span nolMenuItemLead style="width: var(--nol-icon); height: var(--nol-icon)"></span></button>
      <button nol-menu-item label="Reports"><nol-spinner nolMenuItemLead [isDelayed]="false" /></button>
      <button nol-menu-item label="Astra"><nol-avatar nolMenuItemLead name="Astra" [size]="small" [decorative]="true" /></button>
      <button nol-menu-item label="Nova" tag="Beta" shortcut="Ctrl+N" [checked]="true"><nol-avatar nolMenuItemLead name="Nova" [size]="small" [decorative]="true" /></button>
      <button nol-menu-item label="Orbit" value="High" [checked]="false"><nol-avatar nolMenuItemLead name="Orbit" [size]="small" [decorative]="true" /></button>
    </nol-menu>`
})
class MenuLeadsHostComponent {
  protected readonly small: AvatarSize = AvatarSize.Small;
}

@Component({
  imports: [IconButtonComponent, MenuComponent, MenuItemActionDirective, MenuItemComponent, MenuItemRowComponent],
  template: `
    <nol-menu label="Folders" [minWidth]="20">
      <button nol-menu-item class="line" label="Plain"></button>
      <nol-menu-item-row>
        <button nol-menu-item class="line" icon="folder" label="Harbour" note="Main"></button>
        <button type="button" nol-icon-button nolMenuItemAction icon="sync_alt" label="Replace the folder"></button>
        <button type="button" nol-icon-button nolMenuItemAction icon="open_in_new" label="Show the folder"></button>
      </nol-menu-item-row>
      <nol-menu-item-row>
        <button nol-menu-item class="line" icon="folder" label="Tides"></button>
        <button type="button" nol-icon-button nolMenuItemAction icon="open_in_new" label="Show tides"></button>
      </nol-menu-item-row>
      <nol-menu-item-row>
        <button nol-menu-item icon="folder" label="Reefs" description="~/Projects/reefs"></button>
        <button type="button" nol-icon-button nolMenuItemAction icon="open_in_new" label="Show reefs"></button>
      </nol-menu-item-row>
      <button nol-menu-item class="line" icon="add" label="Add a folder"></button>
    </nol-menu>`
})
class MenuActionsHostComponent {
}

@Component({
  imports: [ToolCallComponent],
  template: `
    <div style="width: 20rem">
      @for (call of calls; track call.id) {
        <nol-tool-call [call]="call" [quiet]="true" />
      }
    </div>`
})
class QuietCallsHostComponent {
  protected readonly calls: readonly ToolCall[] = ["first", "second"].map(t =>
    new ToolCall(t, `Read the ${t} map`, ToolCallKind.Read, ToolCallStatus.Succeeded, { output: "ok" }));
}

@Component({
  imports: [ChoiceRowComponent, RadioGroupComponent],
  template: `
    <div style="width: 20rem">
      <nol-radio-group class="choices" label="Branch" value="main">
        <nol-choice-row value="main" label="Main" />
        <nol-choice-row value="tides" label="Tides" />
        <nol-choice-row value="reefs" label="Reefs" description="The survey of last year" />
        <nol-choice-row value="harbour" label="Harbour" description="The map of the coast" />
      </nol-radio-group>
    </div>
    <div style="width: 20rem">
      <div class="choices" role="group" aria-label="Checks">
        <nol-choice-row label="Lint" [type]="checkbox" />
        <nol-choice-row label="Build" [type]="checkbox" />
        <nol-choice-row label="Test" description="Every spec" [type]="checkbox" />
        <nol-choice-row label="Docs" description="The docs site" [type]="checkbox" />
      </div>
    </div>`
})
class ChoiceRowsHostComponent {
  protected readonly checkbox: ChoiceRowType = ChoiceRowType.Checkbox;
}

describe("The size of a row", () => {
  const before = "::before";
  const sizes: readonly TextSize[] = [new TextSize(13, 13), new TextSize(12, 12), new TextSize(18, 18), new TextSize(12, 18), new TextSize(18, 12)];
  const rows: readonly RowPart[] = [
    new RowPart("menu row", GalleryMenuComponent, "[nol-menu-item]:not(:has(.nol-menu-item-description, .nol-menu-item-detail))", before),
    new RowPart("select option", GallerySelectComponent, ".nol-select-option", before, ".nol-select-button"),
    new RowPart("completion option", GalleryCompletionListComponent, ".nol-completion-option:not(:has(.nol-completion-description))", before),
    new RowPart("quick input option", GalleryQuickInputComponent, ".nol-quick-input-option", before),
    new RowPart("tree row", GalleryTreeComponent, "nol-gallery-cell[aria-label=\"Focus\"] .nol-tree-row"),
    new RowPart("virtual list option", GalleryVirtualListComponent, "nol-gallery-cell[aria-label=\"Default\"] .nol-virtual-list-option"),
    new RowPart("quiet tool call", GalleryToolCallComponent, ".nol-tool-call-quiet:not(.nol-tool-call-expanded)", before)
  ];
  const single: readonly RowPart[] = [
    new RowPart("tab", GalleryTabComponent, ".nol-tab-pill"),
    new RowPart("section header", GallerySectionHeaderComponent, ".nol-gallery-sections > .nol-section-header-collapsible"),
    new RowPart("group header", GalleryGroupHeaderComponent, ".nol-gallery-sections > nol-group-header"),
    new RowPart("choice row", GalleryChoiceRowComponent, ".nol-gallery-cell-specimen > .nol-choice-row:not(.nol-gallery-narrow)"),
    new RowPart("choice pill", GalleryChoicePillsComponent, "nol-choice-pills:not(.nol-gallery-narrow) .nol-choice-pill"),
    new RowPart("pill on a reference card", GalleryLinkReferenceChipComponent, ".nol-link-reference-card-pill")
  ];
  const headers: readonly RowPart[] = [
    new RowPart("tool call", GalleryToolCallComponent, ".nol-tool-call:not(.nol-tool-call-expanded, .nol-tool-call-plain, .nol-tool-call-quiet)"),
    new RowPart("file of a diff", GalleryDiffViewComponent, ".nol-diff-file:not(:has(.nol-diff-file-body))")
  ];
  const controls: readonly RowPart[] = [
    new RowPart("button", GalleryButtonComponent, ".nol-button:not(.nol-button-accent)"),
    new RowPart("text field", GalleryTextFieldComponent, "input.nol-text-field"),
    new RowPart("select", GallerySelectComponent, ".nol-select-button"),
    new RowPart("address bar", GalleryAddressBarComponent, ".nol-address-bar-field"),
    new RowPart("quick input's field", GalleryQuickInputComponent, ".nol-quick-input-field"),
    new RowPart("state on a reference card", GalleryLinkReferenceChipComponent, ".nol-link-reference-card-state")
  ];
  let fixture: ComponentFixture<unknown> | null = null;

  async function showAsync(part: RowPart): Promise<void> {
    document.body.classList.add("nol-type-scope");
    fixture = await GalleryFixture.showSectionAsync(part.gallery);
    if (!Object.isNull(part.opener))
      DomFixture.one(document, part.opener).click();
    await DomChangeFixture.untilAsync(() => {
      fixture?.detectChanges();
      expect(DomFixture.all(document, part.selector).length).toBeGreaterThan(0);
    });
  }

  // The parts once the text has the size.
  async function resizeAsync(part: RowPart, size: TextSize): Promise<HTMLElement[]> {
    AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, size.panel);
    document.body.style.setProperty("--nol-type-scale", String(size.scale));
    await fixture?.whenStable();
    return DomFixture.all(document, part.selector);
  }

  // Each two rows that follow one another in the same list. A menu's row with action buttons is held by an
  // element of its own, before its buttons.
  const pairsOf = (found: readonly HTMLElement[]): RowPair[] => found.flatMap(t => {
    const holder = "nol-menu-item-row";
    const item = t.closest(holder) ?? t;
    const following = item.nextElementSibling ?? item.parentElement?.nextElementSibling?.firstElementChild ?? null;
    const next = following?.matches(holder) === true ? following.firstElementChild : following;
    return next instanceof HTMLElement && found.includes(next) ? [new RowPair(t, next)] : [];
  });

  const gapsOf = (found: readonly HTMLElement[], pseudo: string | null): number[] =>
    pairsOf(found).map(t => RowFill.of(t.lower, pseudo).top - RowFill.of(t.upper, pseudo).bottom);

  // What a click between two rows reaches, at the start, the middle and the end of the gap.
  const reachedBetween = (pair: RowPair, pseudo: string | null): (Element | null)[] => {
    pair.lower.scrollIntoView({ block: "nearest" });
    pair.upper.scrollIntoView({ block: "nearest" });
    const box = pair.upper.getBoundingClientRect();
    const middle = (RowFill.of(pair.upper, pseudo).bottom + RowFill.of(pair.lower, pseudo).top) / 2;
    return [box.left + 1, box.left + box.width / 2, box.right - 1].map(t => document.elementFromPoint(t, middle));
  };

  const isWrappedAway = (element: Element): boolean => {
    const detail = element.closest(".nol-section-header-detail");
    return !Object.isNull(detail) && element.getBoundingClientRect().top >= detail.getBoundingClientRect().bottom;
  };

  // The words an element shows, without those only a screen reader reads, such as a section header's detail that has no room and wraps out of
  // sight whole.
  const wordsOf = (element: Element): DOMRect[] => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const found: DOMRect[] = [];
    while (!Object.isNull(walker.nextNode())) {
      const parent = walker.currentNode.parentElement;
      if (Object.isNull(parent) || !parent.checkVisibility({ visibilityProperty: true }) || getComputedStyle(parent).clipPath !== "none" || isWrappedAway(parent))
        continue;
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      found.push(...[...range.getClientRects()].filter(t => t.width > 1));
    }
    return found;
  };

  const expectAll = (actual: readonly number[], expected: number, message: string): void => {
    expect(actual.length, message).toBeGreaterThan(0);
    expect(actual.filter(t => Math.abs(t - expected) > 1 / 16), message).toEqual([]);
  };

  // Every word and field text has room within the part's background.
  const expectWhole = (found: readonly HTMLElement[], pseudo: string | null, message: string): void => {
    for (const element of found) {
      const fill = RowFill.of(element, pseudo);
      expect(wordsOf(element).filter(t => t.top < fill.top - 0.5 || t.bottom > fill.bottom + 0.5), `${message}: ${element.textContent}`).toEqual([]);
      if (element instanceof HTMLInputElement)
        expect(element.scrollHeight, message).toBeLessThanOrEqual(element.clientHeight);
    }
  };

  afterEach(() => {
    fixture?.destroy();
    fixture = null;
    document.body.classList.remove("nol-type-scope");
    document.body.style.removeProperty("--nol-type-scale");
    AppearanceFixture.reset();
  });

  it.each(rows)("is 1.5rem with corners of 0.25rem, 0.125rem from the next one, for a $name, and grows with its text without cutting it", async part => {
    await showAsync(part);
    for (const size of sizes) {
      const found = await resizeAsync(part, size);
      const fills = found.map(t => RowFill.of(t, part.pseudo));

      expectAll(fills.map(t => t.height), size.height, `height at ${size.toString()}`);
      expectAll(fills.map(t => t.radius), size.toPixels(0.25), `corners at ${size.toString()}`);
      expectAll(gapsOf(found, part.pseudo), size.toPixels(0.125), `gap at ${size.toString()}`);
      expectWhole(found, part.pseudo, size.toString());
    }
  });

  it.each(single)("is 1.5rem with corners of 0.25rem for a $name, and grows with its text without cutting it", async part => {
    await showAsync(part);
    for (const size of sizes) {
      const found = await resizeAsync(part, size);
      const fills = found.map(t => RowFill.of(t, null));

      expectAll(fills.map(t => t.height), size.height, `height at ${size.toString()}`);
      expectAll(fills.map(t => t.radius), size.toPixels(0.25), `corners at ${size.toString()}`);
      expectWhole(found, null, size.toString());
    }
  });

  it.each([
    ...rows.filter(t => t.gallery !== GalleryToolCallComponent),
    new RowPart("mention", GalleryMentionFieldComponent, ".nol-gallery-menu:not(.nol-gallery-narrow) .nol-mention-option", before),
    new RowPart("menu row with action buttons", MenuActionsHostComponent, "[nol-menu-item]", before)
  ])("gives a click in the gap between two rows to one of them, for a $name", async part => {
    if (part.gallery === MenuActionsHostComponent) {
      document.body.classList.add("nol-type-scope");
      fixture = TestBed.createComponent(part.gallery);
    } else
      await showAsync(part);
    for (const size of sizes) {
      const pairs = pairsOf(await resizeAsync(part, size)).slice(0, 4);

      expect(pairs.length, size.toString()).toBeGreaterThan(0);
      for (const pair of pairs) {
        const reached = reachedBetween(pair, part.pseudo).map(t => t?.closest(part.selector) ?? null);
        expect(reached.filter(t => t !== pair.upper && t !== pair.lower), size.toString()).toEqual([]);
      }
    }
  });

  it("gives a click between two quiet tool calls to the button of one of them", async () => {
    document.body.classList.add("nol-type-scope");
    fixture = TestBed.createComponent(QuietCallsHostComponent);
    for (const size of sizes) {
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, size.panel);
      document.body.style.setProperty("--nol-type-scale", String(size.scale));
      await fixture.whenStable();
      const [upper, lower] = DomFixture.all(document, ".nol-tool-call-quiet").map(t => DomFixture.one(t, "button.nol-tool-call-quiet-toggle"));
      const edge = DomFixture.at(DomFixture.all(document, ".nol-tool-call-quiet"), 0).getBoundingClientRect();
      const half = size.toPixels(0.125) / 4;
      const reachedAt = (y: number): (Element | null)[] => [edge.left + 1, edge.left + edge.width / 2, edge.right - 1].map(t => document.elementFromPoint(t, y));

      // The two buttons meet within a pixel, so each point only has to reach one of them.
      const reached = [...reachedAt(edge.bottom - half), ...reachedAt(edge.bottom + half)];
      expect(reached.filter(t => t !== upper && t !== lower), size.toString()).toEqual([]);
    }
  });

  it("answers a click in the gap between two choice rows with exactly one of them, radios and checkboxes, of one line and with a description", async () => {
    const part = new RowPart("choice row", ChoiceRowsHostComponent, ".choices > .nol-choice-row");
    document.body.classList.add("nol-type-scope");
    fixture = TestBed.createComponent(part.gallery);
    const answered: EventTarget[] = [];
    const listen = (event: Event): void => {
      if (event.target instanceof HTMLInputElement)
        answered.push(event.target);
    };
    document.addEventListener("click", listen);
    onTestFinished(() => document.removeEventListener("click", listen));
    for (const size of sizes) {
      const pairs = pairsOf(await resizeAsync(part, size));

      expect(pairs.length, size.toString()).toBe(6);
      for (const pair of pairs)
        for (const reached of reachedBetween(pair, null)) {
          answered.length = 0;
          if (reached instanceof HTMLElement)
            reached.click();
          const message = `${size.toString()}: ${pair.upper.textContent}`;
          expect(answered.length, message).toBe(1);
          expect([DomFixture.one(pair.upper, "input"), DomFixture.one(pair.lower, "input")], message).toContain(answered[0]);
        }
    }
  });

  it("keeps choice rows 0.125rem apart, in a radio group and in an app's own group", async () => {
    const part = new RowPart("choice row", GalleryChoiceRowComponent, ".nol-gallery-narrow > .nol-choice-row");
    await showAsync(part);
    for (const size of sizes) {
      const gaps = gapsOf(await resizeAsync(part, size), null);

      expect(gaps.length, size.toString()).toBeGreaterThanOrEqual(2);
      expectAll(gaps, size.toPixels(0.125), size.toString());
    }
  });

  it.each(headers)("is 1.5rem with its border for a closed $name, which keeps corners of 0.375rem, and grows with its text without cutting it", async part => {
    await showAsync(part);
    for (const size of sizes) {
      const found = await resizeAsync(part, size);
      const fills = found.map(t => RowFill.of(t, null));

      expectAll(fills.map(t => t.height), size.height, `height at ${size.toString()}`);
      expectAll(fills.map(t => t.radius), size.toPixels(0.375), `corners at ${size.toString()}`);
      expectWhole(found, null, size.toString());
    }
  });

  it.each(controls)("is as high as a row for a $name, and grows with its text without cutting it", async part => {
    await showAsync(part);
    for (const size of sizes) {
      const found = await resizeAsync(part, size);

      expectAll(found.map(t => t.getBoundingClientRect().height), size.height, `height at ${size.toString()}`);
      expectWhole(found, null, size.toString());
    }
  });

  it.each([
    new RowPart("section header", GallerySectionHeaderComponent, ".nol-gallery-sections > nol-section-header"),
    new RowPart("group header", GalleryGroupHeaderComponent, ".nol-gallery-sections > nol-group-header")
  ])("keeps the gap between rows from an open $name to its first row, which belongs to its button, and none below a folded one", async part => {
    const firstRowOf = (header: Element): Element | null => header.nextElementSibling?.querySelector(".nol-tree-row") ?? null;
    await showAsync(part);
    for (const size of sizes) {
      const open = (await resizeAsync(part, size)).filter(t => !Object.isNull(firstRowOf(t)));

      expectAll(open.map(t => Number(firstRowOf(t)?.getBoundingClientRect().top) - t.getBoundingClientRect().bottom), size.toPixels(0.125), size.toString());
      for (const header of open) {
        const button = header.querySelector("[aria-expanded]");
        if (Object.isNull(button))
          continue;
        header.scrollIntoView({ block: "center" });
        const box = header.getBoundingClientRect();
        const reached = [box.left + 1, box.left + box.width / 2, box.right - 1].map(t => document.elementFromPoint(t, box.bottom + size.toPixels(0.125) / 2));
        expect(reached, size.toString()).toEqual([button, button, button]);
      }
    }

    const folding = DomFixture.one(document, `${part.selector} [aria-expanded="true"]`);
    folding.click();
    await fixture?.whenStable();
    const folded = DomFixture.closest(folding, part.selector);
    expect([folding.getAttribute("aria-expanded"), getComputedStyle(folded).marginBottom]).toEqual(["false", "0px"]);
  });

  it.each([
    new RowPart("tree row", LongRowsHostComponent, ".nol-tree-row"),
    new RowPart("virtual list option", LongRowsHostComponent, ".nol-virtual-list-option")
  ])("keeps the icons and buttons of a $name whose text wraps on its first line, where they are in a row of one line", async part => {
    document.body.classList.add("nol-type-scope");
    fixture = TestBed.createComponent(part.gallery);
    for (const size of sizes) {
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, size.panel);
      document.body.style.setProperty("--nol-type-scale", String(size.scale));
      await fixture.whenStable();
      await DomChangeFixture.untilAsync(() => {
        const row = DomFixture.one(document, part.selector);
        const lines = wordsOf(DomFixture.one(row, ".nol-tree-label, .long-text"));
        const beside = DomFixture.all(row, ".material-symbols-rounded:not(.nol-icon-button *), .nol-icon-button");
        const box = row.getBoundingClientRect();

        expect(lines.length, size.toString()).toBeGreaterThan(1);
        expect(beside.length).toBe(2);
        expectAll(beside.map(t => t.getBoundingClientRect()).map(t => t.top + t.height / 2 - box.top), size.height / 2, `icons at ${size.toString()}`);
        // A word's box is as high as its font's letters, rounded, so its middle is up to a pixel from its line's.
        const first = DomFixture.at(lines, 0);
        expect(Math.abs(first.top + first.height / 2 - box.top - size.height / 2), `first line at ${size.toString()}`).toBeLessThanOrEqual(1);
        expectWhole([row], null, size.toString());
      });
    }
  });

  it("keeps a menu row of one line 1.5rem high whatever stands in it: an icon, a spinner, a small avatar, a badge, a key, a value or a check mark", async () => {
    document.body.classList.add("nol-type-scope");
    fixture = TestBed.createComponent(MenuLeadsHostComponent);
    for (const size of sizes) {
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, size.panel);
      document.body.style.setProperty("--nol-type-scale", String(size.scale));
      await fixture.whenStable();
      const found = DomFixture.all(document, "[nol-menu-item]");

      expect(found.length).toBe(6);
      expectAll(found.map(t => RowFill.of(t, before).height), size.height, size.toString());
      expectAll(gapsOf(found, before), size.toPixels(0.125), `gap at ${size.toString()}`);
    }
  });

  it("keeps menu rows with action buttons 1.5rem high and 0.125rem from the rows around them, each button's background within its row's", async () => {
    document.body.classList.add("nol-type-scope");
    fixture = TestBed.createComponent(MenuActionsHostComponent);
    for (const size of sizes) {
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, size.panel);
      document.body.style.setProperty("--nol-type-scale", String(size.scale));
      await fixture.whenStable();
      const found = DomFixture.all(document, "[nol-menu-item]");
      const gaps = gapsOf(found, before);

      expect(gaps.length, size.toString()).toBe(4);
      expectAll(gaps, size.toPixels(0.125), `gap at ${size.toString()}`);
      expectAll(found.filter(t => t.classList.contains("line")).map(t => RowFill.of(t, before).height), size.height, `height at ${size.toString()}`);
      expectWhole(found, before, size.toString());
      for (const holder of DomFixture.all(document, "nol-menu-item-row")) {
        const fill = RowFill.of(DomFixture.one(holder, "[nol-menu-item]"), before);
        const buttons = DomFixture.all(holder, ".nol-menu-item-action").map(t => RowFill.of(t, before));

        expect(buttons.filter(t => t.top < fill.top - 0.5 || t.bottom > fill.bottom + 0.5), `buttons at ${size.toString()}`).toEqual([]);
      }
    }
  });

  it.each(["badge", "small badge", "small avatar", "icon button avatar", "byline avatar", "icon avatar", "icon button in an element", "icon button in a flex element"])("keeps a virtual list option of one line 1.5rem high with a %s", async name => {
    document.body.classList.add("nol-type-scope");
    const created = TestBed.createComponent(OptionPartsHostComponent);
    fixture = created;
    created.componentInstance.part.set(name);
    for (const size of sizes) {
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, size.panel);
      document.body.style.setProperty("--nol-type-scale", String(size.scale));
      await fixture.whenStable();
      await DomChangeFixture.untilAsync(() => {
        const options = DomFixture.all(document, ".nol-virtual-list-option");
        const middles = options.flatMap(t => DomFixture.all(t, ".beside").map(b => b.getBoundingClientRect()).map(b => b.top + b.height / 2 - t.getBoundingClientRect().top));

        expect(options.length).toBe(2);
        expectAll([DomFixture.at(options, 0).getBoundingClientRect().height], size.height, `height at ${size.toString()}`);
        expect(wordsOf(DomFixture.one(DomFixture.at(options, 1), ".long-text")).length, size.toString()).toBeGreaterThan(1);
        expect(middles.filter(t => Math.abs(t - size.height / 2) > 1 / 16), `middles at ${size.toString()}`).toEqual([]);
        expect(middles.length).toBe(name.includes("element") ? 0 : 2);
      });
    }
  });

  it("keeps Retry and the first line of its message in one line when a long list's error wraps", async () => {
    const part = new RowPart("long list's error", GalleryVirtualListComponent, ".nol-virtual-list-failure");
    await showAsync(part);
    for (const size of sizes) {
      const failure = DomFixture.at(await resizeAsync(part, size), 0);
      DomFixture.closest(failure, "nol-virtual-list").style.width = `${String(size.toPixels(11))}px`;
      await DomChangeFixture.untilAsync(() => {
        const lines = wordsOf(DomFixture.one(failure, "nol-field-message"));
        const retry = DomFixture.one(failure, "button").getBoundingClientRect();
        const first = DomFixture.at(lines, 0);

        expect(lines.length, size.toString()).toBeGreaterThan(1);
        expectAll([retry.top - failure.getBoundingClientRect().top], size.toPixels(0.5), `Retry at ${size.toString()}`);
        expect(Math.abs(first.top + first.height / 2 - retry.top - retry.height / 2), `first line at ${size.toString()}`).toBeLessThanOrEqual(1);
      });
    }
  });

  const bordered: readonly RowPart[] = [
    new RowPart("a text field", GalleryTextFieldComponent, ".nol-text-field-box > .nol-icon-button"),
    new RowPart("an address bar", GalleryAddressBarComponent, ".nol-address-bar-field .nol-icon-button"),
    new RowPart("a tool call's header", GalleryToolCallComponent, ".nol-tool-call-header > .nol-icon-button"),
    new RowPart("the header of a diff's file", GalleryDiffViewComponent, ".nol-diff-file-header > .nol-icon-button")
  ];

  for (const theme of AppearanceFixture.themes)
    for (const mode of AppearanceFixture.modes)
      it.each(bordered)(`draws the icon buttons in $name four border widths smaller, and a click reaches the whole target, in the ${theme.id} theme in ${mode} mode`, async part => {
        await showAsync(part);
        AppearanceFixture.apply(theme, mode);
        await fixture?.whenStable();
        const found = DomFixture.all(document, part.selector);
        const [button, border, pointer] = ["icon-button", "border-width", "pointer-target"].map(t => AppearanceFixture.measureLook(t)) as [number, number, number];
        const faces = found.map(t => getComputedStyle(t, before));

        expect(border).toBeGreaterThan(0);
        expectAll(faces.map(t => Number.parseFloat(t.width)), button - 4 * border, "background's width");
        expectAll(faces.map(t => Number.parseFloat(t.height)), button - 4 * border, "background's height");
        expectAll(found.map(t => t.getBoundingClientRect().height), Math.max(pointer, button), "target");
      });

  it.each(bordered)("draws the icon buttons in $name four border widths smaller, clear of its border, and a click reaches as much as before", async part => {
    await showAsync(part);
    for (const size of sizes) {
      const found = await resizeAsync(part, size);
      const border = Number.parseFloat(getComputedStyle(document.body).getPropertyValue("--nol-border-width"));

      expect(border, size.toString()).toBeGreaterThan(0);
      expectAll(found.map(t => Number.parseFloat(getComputedStyle(t, before).height)), size.toPixels(1.5) - 4 * border, `background at ${size.toString()}`);
      expect(found.filter(t => t.getBoundingClientRect().height < Math.max(24, 24 * size.scale) - 1 / 16), size.toString()).toEqual([]);
    }
  });

  it("gives what fills a corner of a diff's file the corner inside its border, open, open without changes and closed", async () => {
    const cornersOf = (element: Element): string[] => {
      const style = getComputedStyle(element);
      return [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius];
    };
    const part = new RowPart("file of a diff", GalleryDiffViewComponent, ".nol-diff-file");
    await showAsync(part);
    for (const size of sizes) {
      const files = await resizeAsync(part, size);
      const states = new Set<string>();
      for (const file of files) {
        const style = getComputedStyle(file);
        const inner = Number.parseFloat(style.borderTopLeftRadius) - Number.parseFloat(style.borderTopWidth);
        const header = cornersOf(DomFixture.one(file, ".nol-diff-file-header")).map(t => Number.parseFloat(t));
        const body = file.querySelector(".nol-diff-file-body");
        const isOpen = !Object.isNull(body);
        const isEmpty = isOpen && body.childElementCount === 0;
        states.add(isEmpty ? "empty" : isOpen ? "open" : "closed");
        const drawn = !isOpen || isEmpty ? header : [...header.slice(0, 2), ...cornersOf(body).slice(2).map(t => Number.parseFloat(t))];

        expectAll(drawn, inner, size.toString());
        if (isEmpty)
          expect(body.getBoundingClientRect().height, size.toString()).toBe(0);
        else if (isOpen)
          expect(getComputedStyle(body).overflow).toBe("clip");
      }
      expect([...states].sort((a, b) => a.localeCompare(b))).toEqual(["closed", "empty", "open"]);
    }
  });

  it("gives the icon buttons beside a canvas's buttons the buttons' height, their fills too", async () => {
    const part = new RowPart("canvas", GalleryCanvasComponent, ".nol-canvas-bar > .nol-icon-button");
    await showAsync(part);
    for (const size of sizes) {
      const found = await resizeAsync(part, size);

      expectAll(found.map(t => Number.parseFloat(getComputedStyle(t, before).height)), size.height, `fill at ${size.toString()}`);
      expectAll(DomFixture.all(document, ".nol-canvas-bar > button").map(t => t.getBoundingClientRect().height), size.height, `height at ${size.toString()}`);
    }
  });

  it("is the height of a code block's header over its divider, which grows with its text without cutting it", async () => {
    const part = new RowPart("code block", GalleryCodeBlockComponent, ".nol-code-block-header");
    await showAsync(part);
    for (const size of sizes) {
      const found = await resizeAsync(part, size);

      expectAll(found.map(t => t.getBoundingClientRect().height - Number.parseFloat(getComputedStyle(t).borderBottomWidth)), size.height, size.toString());
      expectWhole(found, null, size.toString());
    }
  });

  it("keeps a mention's row 2.5rem high for its avatar, 0.125rem from the next one with corners of 0.25rem", async () => {
    const part = new RowPart("mention", GalleryMentionFieldComponent, ".nol-gallery-menu:not(.nol-gallery-narrow) .nol-mention-option", before);
    await showAsync(part);
    for (const size of sizes) {
      const found = await resizeAsync(part, size);
      const fills = found.map(t => RowFill.of(t, before));

      expectAll(fills.map(t => t.height), size.toPixels(2.5), `height at ${size.toString()}`);
      expectAll(fills.map(t => t.radius), size.toPixels(0.25), `corners at ${size.toString()}`);
      expectAll(gapsOf(found, before), size.toPixels(0.125), `gap at ${size.toString()}`);
      expectWhole(found, before, size.toString());
    }
  });

  it("gives a click on an address bar's folder the whole height of the field, over its border too", async () => {
    const part = new RowPart("folder", GalleryAddressBarComponent, ".nol-address-bar-crumbs > .nol-address-bar-segment");
    await showAsync(part);
    for (const size of sizes) {
      await resizeAsync(part, size);
      await DomChangeFixture.untilAsync(() => {
        const target = DomFixture.one(document, part.selector);
        target.scrollIntoView({ block: "center" });
        const box = target.getBoundingClientRect();
        const field = DomFixture.closest(target, ".nol-address-bar-field").getBoundingClientRect();
        const reached = [field.top + 0.25, field.bottom - 0.25].map(t => document.elementFromPoint(box.left + box.width / 2, t)?.closest(".nol-address-bar-segment"));
        expect(reached, size.toString()).toEqual([target, target]);
      });
    }
  });
});
