/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, LOCALE_ID, PLATFORM_ID, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { page } from "vitest/browser";

import { AvatarComponent } from "../../../../src/app/components/avatar/avatar.component";
import { AvatarSize } from "../../../../src/app/enums/avatar-size";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { DocumentTokens } from "../../../../src/app/models/document-tokens";
import { ResizeTokens } from "../../../../src/app/models/resize-tokens";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { CountingResizeObserversFixture } from "../../../fixtures/counting-resize-observers.fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { GalleryFixture } from "../../../fixtures/gallery.fixture";
import { HoldingResizeObserversFixture } from "../../../fixtures/holding-resize-observers.fixture";
import { NoCanvasContextsFixture } from "../../../fixtures/no-canvas-contexts.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

@Component({
  imports: [AvatarComponent],
  template: `<nol-avatar [name]="name()" [image]="image()" [initials]="initials()" [color]="color()" [colorKey]="colorKey()" [size]="size()" [label]="label()"
    [decorative]="decorative()" [unavailable]="unavailable()" />`
})
class AvatarHostComponent {
  public readonly name = signal("ada");
  public readonly image = signal<string | null>(null);
  public readonly initials = signal<string | null>(null);
  public readonly color = signal<number | null>(null);
  public readonly colorKey = signal<string | null>(null);
  public readonly size = signal(AvatarSize.Normal);
  public readonly label = signal("");
  public readonly decorative = signal(false);
  public readonly unavailable = signal(false);
}

class InitialsAdvance {
  public readonly laid: number;
  public readonly measured: number;

  public constructor(laid: number, measured: number) {
    this.laid = laid;
    this.measured = measured;
  }
}

class AvatarPixels {
  public readonly width: number;
  public readonly height: number;
  public readonly at: (x: number, y: number) => string;

  public constructor(width: number, height: number, at: (x: number, y: number) => string) {
    this.width = width;
    this.height = height;
    this.at = at;
  }
}

class FailingImage {
  public readonly kind: string;
  public readonly address: string;

  public constructor(kind: string, address: string) {
    this.kind = kind;
    this.address = address;
  }
}

class PairRoom {
  public readonly size: AvatarSize;
  public readonly pair: string;
  public readonly room: number;
  public readonly advance: InitialsAdvance;

  public constructor(size: AvatarSize, pair: string, room: number, advance: InitialsAdvance) {
    this.size = size;
    this.pair = pair;
    this.room = room;
    this.advance = advance;
  }
}

class FittedInitials {
  public readonly isScaled: boolean;
  public readonly isInside: boolean;

  public constructor(isScaled: boolean, isInside: boolean) {
    this.isScaled = isScaled;
    this.isInside = isInside;
  }
}

class DrawnInitials {
  public readonly size: AvatarSize;
  public readonly shown: string;
  public readonly scale: string;
  public readonly isInside: boolean;

  public constructor(size: AvatarSize, shown: string, scale: string, isInside: boolean) {
    this.size = size;
    this.shown = shown;
    this.scale = scale;
    this.isInside = isInside;
  }
}

class InitialsRoom {
  public readonly room: number;
  public readonly advance: InitialsAdvance;

  public constructor(room: number, advance: InitialsAdvance) {
    this.room = room;
    this.advance = advance;
  }
}

describe("AvatarComponent", () => {
  let fixture: ComponentFixture<AvatarHostComponent>;
  let host: AvatarHostComponent;

  const avatar = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-avatar");
  const shown = (): string | undefined => avatar().textContent?.trim();
  const expectLetterCentred = (): void => {
    const box = avatar().getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(avatar());
    const letter = range.getBoundingClientRect();
    expect([letter.width > 0, letter.height > 0, letter.left >= box.left, letter.right <= box.right, letter.top >= box.top, letter.bottom <= box.bottom])
      .toEqual([true, true, true, true, true, true]);
    AppearanceFixture.expectPixels(letter.left - box.left, box.right - letter.right);
    expect(Math.abs((letter.top - box.top) - (box.bottom - letter.bottom)), "the letter's gaps above and below, whose text line lands on a whole pixel").toBeLessThanOrEqual(1);
  };
  const roomAround = (across: readonly number[], down: readonly number[]): number => {
    const style = getComputedStyle(avatar());
    const box = avatar().getBoundingClientRect();
    const radius = (box.width - Number.parseFloat(style.borderLeftWidth) - Number.parseFloat(style.borderRightWidth)) / 2;
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    return radius - Math.max(...across.flatMap(t => down.map(u => Math.hypot(t - x, u - y))));
  };
  const drawnScale = (): string => DomFixture.one(avatar(), ".nol-avatar-initials").style.transform;
  const drawnShrink = (): number => Number.parseFloat(/^scale\((.+)\)$/u.exec(drawnScale())?.[1] ?? "1");
  const room = (): number => {
    const letters = DomFixture.one(avatar(), ".nol-avatar-initials");
    const drawn = letters.getBoundingClientRect();
    const font = getComputedStyle(letters);
    const context = document.createElement("canvas").getContext("2d");
    if (Object.isNull(context))
      throw new Error("The canvas has no 2D context.");
    context.font = `${font.fontStyle} ${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
    const line = context.measureText(letters.innerText);
    context.font = `${font.fontStyle} ${font.fontWeight} 1000px ${font.fontFamily}`;
    const ink = context.measureText(letters.innerText);
    const shrink = drawnShrink();
    const scale = Number.parseFloat(font.fontSize) / 1000 * shrink;
    const baseline = drawn.top + ((drawn.height / shrink - line.fontBoundingBoxAscent - line.fontBoundingBoxDescent) / 2 + line.fontBoundingBoxAscent) * shrink;
    return roomAround([drawn.left - ink.actualBoundingBoxLeft * scale, drawn.right - (ink.width - ink.actualBoundingBoxRight) * scale],
      [baseline - ink.actualBoundingBoxAscent * scale, baseline + ink.actualBoundingBoxDescent * scale]);
  };
  const advance = (): InitialsAdvance => {
    const letters = DomFixture.one(avatar(), ".nol-avatar-initials");
    const font = getComputedStyle(letters);
    const context = document.createElement("canvas").getContext("2d");
    if (Object.isNull(context))
      throw new Error("The canvas has no 2D context.");
    context.font = `${font.fontStyle} ${font.fontWeight} 1000px ${font.fontFamily}`;
    return new InitialsAdvance(letters.getBoundingClientRect().width / drawnShrink(), context.measureText(letters.innerText).width * Number.parseFloat(font.fontSize) / 1000);
  };
  const textRoom = (): number => {
    const range = document.createRange();
    range.selectNodeContents(avatar());
    const letters = range.getBoundingClientRect();
    return roomAround([letters.left, letters.right], [letters.top, letters.bottom]);
  };
  const pixelsAsync = async (): Promise<AvatarPixels> => {
    const shot = new Image();
    shot.src = `data:image/png;base64,${await page.screenshot({ element: avatar(), save: false })}`;
    await shot.decode();
    const canvas = document.createElement("canvas");
    canvas.width = shot.width;
    canvas.height = shot.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (Object.isNull(context))
      throw new Error("The canvas has no 2D context.");
    context.drawImage(shot, 0, 0);
    return new AvatarPixels(shot.width, shot.height, (x, y) => context.getImageData(Math.round(x), Math.round(y), 1, 1).data.join(","));
  };
  const expectCircleAsync = async (size: AvatarSize): Promise<void> => {
    const pixels = await pixelsAsync();
    const scale = pixels.width / avatar().getBoundingClientRect().width;
    const radius = pixels.width / 2;
    const center = (pixels.width - 1) / 2;
    const along = (distance: number): string => pixels.at(center + distance / Math.SQRT2, center + distance / Math.SQRT2);
    const outside = pixels.at(0, 0);
    const edge = Array.from({ length: Math.ceil(1.5 * scale) + 1 }, (_, t) => along(radius - 1.5 * scale + t));

    expect([pixels.width, pixels.height], `the ${size} avatar's screenshot`).toEqual([pixels.height, pixels.width]);
    expect(along(radius + (radius * Math.SQRT2 - radius) * 0.35), `outside the ${size} avatar's circle, inside a square's rounded corner`).toBe(outside);
    expect(edge.some(t => t !== outside), `the ${size} avatar's edge on its diagonal`).toBe(true);
  };
  const painted = (): string => avatar().style.getPropertyValue("--nol-avatar-fill");
  const hues = (names: readonly string[]): string[] => names.map(t => `var(--nol-avatar-${t})`);

  async function renderAsync(change: (host: AvatarHostComponent) => void = () => undefined): Promise<void> {
    fixture = TestBed.createComponent(AvatarHostComponent);
    host = fixture.componentInstance;
    change(host);
    await fixture.whenStable();
  }

  async function changeAsync(change: () => void): Promise<void> {
    change();
    await fixture.whenStable();
  }

  afterEach(() => AppearanceFixture.reset());

  it("shows the first character of its name in upper case, a whole astral character, its given initials, or nothing for a blank name", async () => {
    await renderAsync();
    const texts = [shown()];
    await changeAsync(() => host.name.set("\u{10428}lice"));
    texts.push(shown());
    await changeAsync(() => host.initials.set("RV"));
    texts.push(shown());
    await changeAsync(() => {
      host.initials.set(null);
      host.name.set(" ");
    });
    texts.push(shown());

    expect(texts).toEqual(["A", "\u{10400}", "RV", ""]);
  });

  it("shows only the first character of its initials or name at the icon size, a whole astral character, nothing for a blank name, and all its initials again at the other sizes", async () => {
    await renderAsync(t => {
      t.size.set(AvatarSize.Icon);
      t.initials.set("\u{10400}V");
    });
    const texts = [shown()];
    await changeAsync(() => host.initials.set(null));
    texts.push(shown());
    await changeAsync(() => host.name.set(" "));
    texts.push(shown());
    await changeAsync(() => {
      host.initials.set("RV");
      host.size.set(AvatarSize.Small);
    });
    texts.push(shown());

    expect(texts).toEqual(["\u{10400}", "A", "", "RV"]);
  });

  it("takes the first character as the reader sees it, a flag, an emoji joined of several or a letter with its accent, from its name and at the icon size from its initials", async () => {
    await renderAsync(t => t.name.set("\u{1F1E9}\u{1F1EA} Team"));
    const texts = [shown()];
    await changeAsync(() => host.name.set("\u{1F469}\u{200D}\u{1F4BB}x"));
    texts.push(shown());
    await changeAsync(() => host.name.set("e\u0301mile"));
    texts.push(shown());
    await changeAsync(() => {
      host.size.set(AvatarSize.Icon);
      host.initials.set("\u{1F469}\u{200D}\u{1F4BB}V");
    });
    texts.push(shown());

    expect(texts).toEqual(["\u{1F1E9}\u{1F1EA}", "\u{1F469}\u{200D}\u{1F4BB}", "E\u0301", "\u{1F469}\u{200D}\u{1F4BB}"]);
  });

  it("writes its initial in the app's locale", async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: "tr" }] });
    await renderAsync(t => t.name.set("irem"));

    expect(shown()).toBe("İ");
  });

  it("shows an image in place of its initials, hidden from assistive technology", async () => {
    await renderAsync(t => t.image.set("data:image/gif;base64,R0lGODlhAQABAAAAACw="));
    const image = DomFixture.oneOf(avatar(), "img", HTMLImageElement);

    expect([shown(), image.getAttribute("alt"), image.getAttribute("src")?.startsWith("data:image/gif"), image.classList.contains("nol-avatar-image")]).toEqual(["", "", true, true]);
  });

  it("clips its image to its circle, so the corners show what is behind it", async () => {
    AppearanceFixture.apply();
    await renderAsync(t => t.image.set("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'><rect width='10' height='10' fill='%23ff0000'/></svg>"));
    await DomFixture.oneOf(avatar(), "img", HTMLImageElement).decode();
    const shot = await pixelsAsync();
    const isRed = (x: number, y: number): boolean => shot.at(x, y).startsWith("255,0,0,");
    const [right, bottom] = [shot.width - 1, shot.height - 1];

    expect([isRed(shot.width >> 1, shot.height >> 1), isRed(shot.width >> 1, 2), isRed(2, shot.height >> 1), isRed(0, 0), isRed(right, 0), isRed(0, bottom), isRed(right, bottom)])
      .toEqual([true, true, true, false, false, false, false]);
    await expectCircleAsync(AvatarSize.Normal);
  });

  it("is an image named by its name or its label, says when it is unavailable, and is hidden when decorative", async () => {
    await renderAsync();
    const read = (): (string | null)[] => [avatar().getAttribute("role"), avatar().getAttribute("aria-label"), avatar().getAttribute("aria-hidden")];
    const states = [read()];
    await changeAsync(() => host.label.set("Ada, the reviewer"));
    states.push(read());
    await changeAsync(() => host.unavailable.set(true));
    states.push(read());
    await changeAsync(() => host.decorative.set(true));
    states.push(read());

    expect(states).toEqual([["img", "ada", null], ["img", "Ada, the reviewer", null], ["img", "Ada, the reviewer, unavailable", null], [null, null, "true"]]);
    expect([avatar().classList.contains("nol-avatar-unavailable"), getComputedStyle(avatar()).opacity]).toEqual([true, "0.5"]);
  });

  it("is hidden from assistive technology while its name and label are blank, even when unavailable, and named again once it has a label", async () => {
    await renderAsync(t => {
      t.name.set("  ");
      t.unavailable.set(true);
    });
    const read = (): (string | null)[] => [avatar().getAttribute("role"), avatar().getAttribute("aria-label"), avatar().getAttribute("aria-hidden")];
    const blank = read();
    await changeAsync(() => host.label.set(" Ada "));

    expect([blank, read()]).toEqual([[null, null, "true"], ["img", "Ada, unavailable", null]]);
  });

  async function failAsync(address: string): Promise<void> {
    await changeAsync(() => host.image.set(address));
    await DomChangeFixture.untilAsync(() => expect(avatar().querySelector("img")).toBeNull());
    await fixture.whenStable();
  }

  async function expectInitialsForAsync(address: string, background: string, text: string): Promise<void> {
    const box = avatar().getBoundingClientRect();
    await failAsync(address);
    const failed = avatar().getBoundingClientRect();
    const style = getComputedStyle(avatar());

    expect([avatar().querySelector("img"), shown(), [failed.left, failed.top, failed.width, failed.height], [style.backgroundColor, style.color]])
      .toEqual([null, "A", [box.left, box.top, box.width, box.height], [background, text]]);
    expectLetterCentred();
  }

  const LOADING_IMAGE: string = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const failingImages: readonly FailingImage[] = [
    new FailingImage("a data address whose bytes aren't a picture", "data:image/png;base64,bm90IGEgcGljdHVyZQ=="),
    new FailingImage("a file address that doesn't load", "file:///missing/avatar.png")
  ];

  for (const { kind, address } of failingImages)
    for (const mode of AppearanceFixture.modes)
      it(`shows its initials in its own box when its image is ${kind}, in ${mode} mode, and its image again once given one that loads`, async () => {
        AppearanceFixture.apply(DefaultTheme.theme, mode);
        await renderAsync(t => t.color.set(3));
        await expectInitialsForAsync(address, AppearanceFixture.readColor(DefaultTheme.theme, mode, "avatar-green"),
          AppearanceFixture.readColor(DefaultTheme.theme, mode, "avatar-green-text"));
        await changeAsync(() => host.image.set(LOADING_IMAGE));
        const loaded = DomFixture.oneOf(avatar(), "img", HTMLImageElement);
        await loaded.decode();
        const image = loaded.getBoundingClientRect();
        const box = avatar().getBoundingClientRect();

        expect([shown(), loaded.naturalWidth, [image.left, image.top, image.width, image.height]]).toEqual(["", 1, [box.left, box.top, box.width, box.height]]);
      });

  it("tries an address again once it is given it again after another, and shows its initials again when it fails again", async () => {
    const failing = failingImages[0]?.address ?? "";
    await renderAsync();
    await failAsync(failing);
    await changeAsync(() => host.image.set(LOADING_IMAGE));
    await DomFixture.oneOf(avatar(), "img", HTMLImageElement).decode();
    await changeAsync(() => host.image.set(failing));
    const retried = avatar().querySelector("img")?.getAttribute("src");
    await DomChangeFixture.untilAsync(() => expect(avatar().querySelector("img")).toBeNull());

    expect([retried, shown()]).toEqual([failing, "A"]);
  });

  it("shows an address given before the one it replaces has failed, whose failure, heard before the render, then changes nothing", async () => {
    const failing = failingImages[0]?.address ?? "";
    await renderAsync();
    await changeAsync(() => host.image.set(failing));
    const image = DomFixture.oneOf(avatar(), "img", HTMLImageElement);
    host.image.set(LOADING_IMAGE);
    image.dispatchEvent(new Event("error"));
    await fixture.whenStable();
    await image.decode();

    expect([avatar().querySelector("img") === image, image.getAttribute("src"), image.naturalWidth, shown()]).toEqual([true, LOADING_IMAGE, 1, ""]);
  });

  for (const { kind, address } of failingImages)
    it(`shows its initials in its own box, with its border and its letter at least 4.5:1, when its image is ${kind}, in forced colors`, async () => {
      AppearanceFixture.apply();
      await ForcedColorsFixture.activateAsync();
      try {
        await renderAsync(t => t.color.set(3));
        const style = getComputedStyle(avatar());
        await expectInitialsForAsync(address, style.backgroundColor, style.color);
        const failed = getComputedStyle(avatar());

        expect([failed.borderTopStyle, failed.borderTopWidth, failed.borderTopColor, AppearanceFixture.contrast(failed.color, ForcedColorsFixture.resolve("Canvas")) >= 4.5])
          .toEqual(["solid", "1px", ForcedColorsFixture.resolve("CanvasText"), true]);
      } finally {
        await ForcedColorsFixture.resetAsync();
      }
    });

  it("keeps its 1px border, in the system text color, and its initials at least 4.5:1, in forced colors, and its icon size's letter inside it and centred both ways", async () => {
    AppearanceFixture.apply();
    await ForcedColorsFixture.activateAsync();
    try {
      await renderAsync(t => t.color.set(3));
      const style = getComputedStyle(avatar());

      expect([style.borderTopStyle, style.borderTopWidth, style.borderTopColor, AppearanceFixture.contrast(style.color, ForcedColorsFixture.resolve("Canvas")) >= 4.5])
        .toEqual(["solid", "1px", ForcedColorsFixture.resolve("CanvasText"), true]);
      await changeAsync(() => {
        host.initials.set("RV");
        host.size.set(AvatarSize.Icon);
      });
      const icon = getComputedStyle(avatar());
      expect([shown(), icon.borderTopWidth, icon.borderTopColor]).toEqual(["R", "1px", ForcedColorsFixture.resolve("CanvasText")]);
      AppearanceFixture.expectLook(icon.width, DefaultTheme.theme, "icon", "width");
      expectLetterCentred();
    } finally {
      await ForcedColorsFixture.resetAsync();
    }
  });

  it("sets two initials at the icon button size in the small text size under forced colors, never scaled under it, and keeps the panel size otherwise", async () => {
    AppearanceFixture.apply();
    await renderAsync(t => {
      t.initials.set("AP");
      t.size.set(AvatarSize.IconButton);
    });
    const normal = getComputedStyle(avatar()).fontSize;
    await ForcedColorsFixture.activateAsync();
    try {
      const style = getComputedStyle(avatar());

      expect([shown(), normal]).toEqual(["AP", `${AppearanceFixture.toPixels(0.8125)}px`]);
      expect(style.fontSize).toBe(GalleryFixture.colorOf(document.body, "font-size", "var(--nol-text-small)"));
      await DomChangeFixture.untilAsync(() => expect(drawnScale()).toBe(""));
    } finally {
      await ForcedColorsFixture.resetAsync();
    }
  });

  for (const forced of [false, true])
    it(`fits two wide initials, "MW" and "WW", their letters at least 1px inside its inner circle at every size that shows two${forced ? ", under forced colors, but for the icon button's 12px floor" : ""}`, async () => {
      AppearanceFixture.apply();
      if (forced)
        await ForcedColorsFixture.activateAsync();
      try {
        const rooms: PairRoom[] = [];
        await document.fonts.ready;
        for (const size of [AvatarSize.Normal, AvatarSize.Small, ...forced ? [] : [AvatarSize.IconButton], AvatarSize.Byline])
          for (const pair of ["MW", "WW"]) {
            await renderAsync(t => {
              t.initials.set(pair);
              t.size.set(size);
            });
            await RenderedFrameFixture.nextAsync();
            rooms.push(new PairRoom(size, pair, room(), advance()));
          }

        expect(rooms.filter(t => t.room < 1), `the room between the pair's letters and the circle inside the edge, and their laid and measured advance: ${JSON.stringify(rooms)}`).toEqual([]);
      } finally {
        await ForcedColorsFixture.resetAsync();
      }
    });

  it("keeps two wide initials at the small text's 12px at the icon button size under forced colors, though they then reach past the circle inside its edge", async () => {
    AppearanceFixture.apply();
    await ForcedColorsFixture.activateAsync();
    try {
      await document.fonts.ready;
      await renderAsync(t => {
        t.initials.set("MW");
        t.size.set(AvatarSize.IconButton);
      });
      await RenderedFrameFixture.nextAsync();

      expect([getComputedStyle(avatar()).fontSize, drawnScale(), room() < 1]).toEqual([GalleryFixture.colorOf(document.body, "font-size", "var(--nol-text-small)"), "", true]);
    } finally {
      await ForcedColorsFixture.resetAsync();
    }
  });

  for (const forced of [false, true])
    it(`draws ordinary initials, "RV", and the icon size's "R", at their own size at every size${forced ? ", under forced colors, but the byline's where text lies on whole pixels" : ""}, their letters at least 1px inside its circle`, async () => {
      AppearanceFixture.apply();
      if (forced)
        await ForcedColorsFixture.activateAsync();
      try {
        const drawn: DrawnInitials[] = [];
        const rooms: InitialsRoom[] = [];
        await document.fonts.ready;
        for (const size of [AvatarSize.Normal, AvatarSize.Small, AvatarSize.IconButton, AvatarSize.Icon, AvatarSize.Byline]) {
          await renderAsync(t => {
            t.initials.set("RV");
            t.size.set(size);
          });
          await RenderedFrameFixture.nextAsync();
          drawn.push(new DrawnInitials(size, shown() ?? "", drawnScale(), room() >= 1));
          rooms.push(new InitialsRoom(room(), advance()));
        }

        const wholePixels = Number.isInteger(rooms[0]?.advance.laid);
        const scaleOf = (size: AvatarSize): string => forced && wholePixels && size === AvatarSize.Byline ? "scale(0.984597)" : "";

        expect(drawn, `the room between the letters and the circle inside the edge, and their laid and measured advance: ${JSON.stringify(rooms)}`).toEqual([AvatarSize.Normal, AvatarSize.Small, AvatarSize.IconButton, AvatarSize.Icon, AvatarSize.Byline].map(t => new DrawnInitials(t, t === AvatarSize.Icon ? "R" : "RV", scaleOf(t), true)));
      } finally {
        await ForcedColorsFixture.resetAsync();
      }
    });

  it("fits its initials' text box inside its circle when the browser gives no 2D canvas to measure their letters", async () => {
    AppearanceFixture.apply();
    await document.fonts.ready;
    TestBed.overrideProvider(DocumentTokens.canvasContexts, { useValue: new NoCanvasContextsFixture() });
    await renderAsync(t => t.initials.set("MW"));
    await RenderedFrameFixture.nextAsync();
    const fitted = [drawnScale() !== "", textRoom() >= 1];

    expect(fitted).toEqual([true, true]);
  });

  it("shows its initials on the server platform without starting a resize observer, as when a page is prerendered", async () => {
    const observers = new CountingResizeObserversFixture();
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: "server" }, { provide: ResizeTokens.observers, useValue: observers }] });
    await renderAsync(t => t.initials.set("MW"));

    expect([shown(), observers.count]).toEqual(["MW", 0]);
  });

  it("reads no layout while it renders, and fits its initials once its resize observer hears the browser laid them out", async () => {
    AppearanceFixture.apply();
    await document.fonts.ready;
    const observers = new HoldingResizeObserversFixture();
    TestBed.configureTestingModule({ providers: [{ provide: ResizeTokens.observers, useValue: observers }] });
    const reads = vi.spyOn(Element.prototype, "getBoundingClientRect");
    let layoutReads = -1;
    let drawnWhileHeld = "unread";
    try {
      await renderAsync(t => t.initials.set("MW"));
      await RenderedFrameFixture.nextAsync();
      layoutReads = reads.mock.calls.length;
      drawnWhileHeld = drawnScale();
    } finally {
      reads.mockRestore();
      observers.release();
    }

    expect(layoutReads, "the layout reads while it renders").toBe(0);
    expect(drawnWhileHeld, "the scale drawn before the observer is heard").toBe("");
    expect(drawnScale(), "the scale drawn once the observer is heard").not.toBe("");
  });

  it("fits a shown avatar's initials again when they or its size change, and when new initials keep the same box, as its observer reports anew", async () => {
    AppearanceFixture.apply();
    await document.fonts.ready;
    const observers = new HoldingResizeObserversFixture();
    observers.isHolding = false;
    TestBed.configureTestingModule({ providers: [{ provide: ResizeTokens.observers, useValue: observers }] });
    await renderAsync(t => t.initials.set("RV"));
    await RenderedFrameFixture.nextAsync();
    const ordinary = drawnScale();
    await changeAsync(() => host.initials.set("MW"));
    await RenderedFrameFixture.nextAsync();
    const wide = new FittedInitials(drawnScale() !== "", room() >= 1);
    await changeAsync(() => host.size.set(AvatarSize.Byline));
    await RenderedFrameFixture.nextAsync();
    const byline = new FittedInitials(drawnScale() !== "", room() >= 1);
    observers.isHolding = true;
    await changeAsync(() => host.initials.set("WM"));
    await RenderedFrameFixture.nextAsync();
    const reportsAnew = observers.held.length > 0;
    observers.release();

    expect(ordinary, "the scale drawn for RV").toBe("");
    expect([wide, byline], "MW at the normal size, then at the byline size").toEqual([new FittedInitials(true, true), new FittedInitials(true, true)]);
    expect(reportsAnew, "the observer's report once WM replaces MW in the same box").toBe(true);
    expect(room(), "the room between WM's letters and the circle").toBeGreaterThanOrEqual(1);
  });

  it("fits its initials again when its text grows after it is drawn, and lets them back to their own size when the text shrinks again", async () => {
    AppearanceFixture.apply();
    await document.fonts.ready;
    await renderAsync(t => t.initials.set("AP"));
    await RenderedFrameFixture.nextAsync();
    const letters = DomFixture.one(avatar(), ".nol-avatar-initials");
    const drawn = drawnScale();
    avatar().style.fontSize = "2rem";
    await DomChangeFixture.untilAsync(() => expect(letters.style.transform).not.toBe(drawn));
    const grown = room();
    avatar().style.fontSize = "";
    await DomChangeFixture.untilAsync(() => expect(letters.style.transform).toBe(drawn));

    expect([drawn, grown >= 1]).toEqual(["", true]);
  });

  it("fills with the hue of the author color it is given, or the default hue, and refuses a color that is not one of the eight", async () => {
    await renderAsync();
    const colors = [painted()];
    for (const color of [1, 2, 3, 4, 5, 6, 7, 8]) {
      await changeAsync(() => host.color.set(color));
      colors.push(painted());
    }

    expect(colors).toEqual(hues(["default", "default", "teal", "green", "amber", "orange", "red", "pink", "purple"]));
    for (const color of [0, 9, 1.5])
      await expect(renderAsync(t => t.color.set(color))).rejects.toThrow(`The color must be a whole number from 1 to 8, one of the author colors; ${color} is not.`);
  });

  it("chooses an author color's hue from its color key, the same for the same key across renames and remounts, unless it is given a color, and the default hue without a key", async () => {
    await renderAsync(t => t.colorKey.set("a"));
    const colors: string[] = [];
    for (const key of ["a", "b", "c", "d", "e", "f", "g", "h", "alice", "bob"]) {
      await changeAsync(() => host.colorKey.set(key));
      colors.push(painted());
    }
    await changeAsync(() => host.colorKey.set(null));
    colors.push(painted());
    await changeAsync(() => {
      host.colorKey.set("ada");
      host.name.set("Renamed");
      host.unavailable.set(true);
    });
    const renamed = painted();
    fixture.destroy();
    await renderAsync(t => t.colorKey.set("ada"));
    const remounted = painted();
    await changeAsync(() => host.color.set(2));

    expect(colors).toEqual(hues(["orange", "red", "green", "amber", "default", "teal", "pink", "purple", "purple", "orange", "default"]));
    expect([renamed, remounted, painted()]).toEqual(hues(["amber", "amber", "teal"]));
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`takes its sizes, its letter and its hue's fill and letter colors, with no border, from the ${theme.id} theme in ${mode} mode, a circle at every size`, async () => {
        AppearanceFixture.apply(theme, mode);
        await renderAsync(t => t.color.set(3));
        const style = getComputedStyle(avatar());

        expect([style.backgroundColor, style.color, style.borderTopStyle, style.fontWeight, style.fontSize])
          .toEqual([AppearanceFixture.readColor(theme, mode, "avatar-green"), AppearanceFixture.readColor(theme, mode, "avatar-green-text"), "none", "400",
            GalleryFixture.colorOf(document.body, "font-size", "var(--nol-text-panel)")]);
        AppearanceFixture.expectLook(style.width, theme, "avatar", "width");
        AppearanceFixture.expectLook(style.height, theme, "avatar", "height");
        await expectCircleAsync(AvatarSize.Normal);
        await changeAsync(() => host.size.set(AvatarSize.Small));
        const small = getComputedStyle(avatar());
        AppearanceFixture.expectLook(small.width, theme, "avatar-small", "width");
        AppearanceFixture.expectLook(small.height, theme, "avatar-small", "height");
        await expectCircleAsync(AvatarSize.Small);
        await changeAsync(() => {
          host.initials.set("RV");
          host.size.set(AvatarSize.IconButton);
        });
        const square = avatar().getBoundingClientRect();
        const iconButton = getComputedStyle(avatar());
        AppearanceFixture.expectLook(`${square.width}px`, theme, "icon-button", "width");
        AppearanceFixture.expectLook(`${square.height}px`, theme, "icon-button", "height");
        await expectCircleAsync(AvatarSize.IconButton);
        expect([shown(), iconButton.fontSize]).toEqual(["RV", GalleryFixture.colorOf(document.body, "font-size", "var(--nol-text-panel)")]);
        expectLetterCentred();
        await changeAsync(() => host.image.set("data:image/gif;base64,R0lGODlhAQABAAAAACw="));
        const picture = DomFixture.oneOf(avatar(), "img", HTMLImageElement).getBoundingClientRect();
        const framed = avatar().getBoundingClientRect();
        expect([picture.left, picture.top, picture.width, picture.height]).toEqual([framed.left, framed.top, framed.width, framed.height]);
        await changeAsync(() => host.image.set(null));
        await changeAsync(() => {
          host.initials.set("RV");
          host.size.set(AvatarSize.Icon);
        });
        const icon = getComputedStyle(avatar());
        AppearanceFixture.expectLook(icon.width, theme, "icon", "width");
        AppearanceFixture.expectLook(icon.height, theme, "icon", "height");
        await expectCircleAsync(AvatarSize.Icon);
        expect([shown(), icon.fontSize, icon.backgroundColor, icon.color])
          .toEqual(["R", GalleryFixture.colorOf(document.body, "font-size", "var(--nol-text-small)"),
            AppearanceFixture.readColor(theme, mode, "avatar-green"), AppearanceFixture.readColor(theme, mode, "avatar-green-text")]);
        expectLetterCentred();
        await changeAsync(() => host.size.set(AvatarSize.Byline));
        const byline = getComputedStyle(avatar());
        AppearanceFixture.expectLook(byline.width, theme, "avatar-byline", "width");
        AppearanceFixture.expectLook(byline.height, theme, "avatar-byline", "height");
        await expectCircleAsync(AvatarSize.Byline);
        expect([shown(), byline.fontSize, byline.fontWeight, byline.backgroundColor])
          .toEqual(["RV", GalleryFixture.colorOf(document.body, "font-size", "var(--nol-text-avatar-byline)"), "600", AppearanceFixture.readColor(theme, mode, "avatar-green")]);
        expectLetterCentred();
      });

  for (const mode of AppearanceFixture.modes)
    it(`draws a circle at every size under forced colors in ${mode} mode, its border and initials inside it`, async () => {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      await ForcedColorsFixture.activateAsync();
      try {
        await renderAsync(t => t.initials.set("RV"));
        for (const size of [AvatarSize.Normal, AvatarSize.Small, AvatarSize.IconButton, AvatarSize.Icon, AvatarSize.Byline]) {
          await changeAsync(() => host.size.set(size));
          await expectCircleAsync(size);
          await DomChangeFixture.untilAsync(() => expect(room(), `the room between the ${size} avatar's initials and its circle`).toBeGreaterThanOrEqual(1));
        }
      } finally {
        await ForcedColorsFixture.resetAsync();
      }
    });

  for (const mode of AppearanceFixture.modes)
    it(`keeps its initials at least 4.5:1 against its fill in the default hue and every author color's in ${mode} mode`, async () => {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      await renderAsync();
      const opaque = (color: string): string => {
        const context = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
        return `rgb(${red}, ${green}, ${blue})`;
      };
      const contrasts: number[] = [];
      for (const color of [null, 1, 2, 3, 4, 5, 6, 7, 8]) {
        await changeAsync(() => host.color.set(color));
        const style = getComputedStyle(avatar());
        contrasts.push(AppearanceFixture.contrast(style.color, opaque(style.backgroundColor)));
      }

      expect(contrasts.filter(t => t < 4.5)).toEqual([]);
    });
});
