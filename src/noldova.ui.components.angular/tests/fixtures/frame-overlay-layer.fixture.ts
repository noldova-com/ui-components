/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type WritableSignal, signal } from "@angular/core";
import { onTestFinished } from "vitest";

import type { IOverlayLayer } from "../../src/app/interfaces/i-overlay-layer";
import type { IOverlayLayerHold } from "../../src/app/interfaces/i-overlay-layer-hold";
import { LayerHoldFixture } from "./layer-hold.fixture";

export class FrameOverlayLayerFixture implements IOverlayLayer {
  public static readonly inset: number = 24;

  public readonly areas: WritableSignal<readonly DOMRectReadOnly[]> = signal([]);
  public readonly holds: LayerHoldFixture[] = [];
  public readonly frame: HTMLIFrameElement;
  public readonly document: Document;
  public room: number = Infinity;
  private readonly styles: HTMLStyleElement;

  public constructor() {
    const inset = FrameOverlayLayerFixture.inset;
    this.frame = document.createElement("iframe");
    this.frame.style.cssText = `position: fixed; top: ${inset}px; left: ${inset}px; width: calc(100% - ${inset}px); height: calc(100% - ${inset}px); border: 0;`;
    document.body.append(this.frame);
    const layer = this.frame.contentDocument;
    if (layer === null)
      throw new Error("The frame has no document.");
    this.document = layer;
    for (const name of document.documentElement.getAttributeNames())
      layer.documentElement.setAttribute(name, document.documentElement.getAttribute(name) ?? "");
    this.styles = layer.createElement("style");
    layer.head.append(this.styles);
    layer.body.style.margin = "0";
    const fonts = layer.createElement("style");
    fonts.textContent = FrameOverlayLayerFixture.rules(t => t instanceof CSSFontFaceRule);
    layer.head.append(fonts);
    onTestFinished(() => this.frame.remove());
  }

  public get open(): readonly LayerHoldFixture[] {
    return this.holds.filter(t => !t.isClosed);
  }

  private static rules(isWanted: (rule: CSSRule) => boolean): string {
    return [...document.styleSheets, ...document.adoptedStyleSheets].flatMap(t => [...t.cssRules].filter(isWanted).map(rule => rule.cssText)).join("\n");
  }

  // The fonts the page uses, so a menu is as wide in the layer as in the page from its first frame.
  public async readyAsync(): Promise<void> {
    await document.fonts.ready;
    const used = new Set([...document.fonts].filter(t => t.status === "loaded").map(t => FrameOverlayLayerFixture.nameOf(t)));
    await Promise.all([...this.document.fonts].filter(t => used.has(FrameOverlayLayerFixture.nameOf(t))).map(t => t.load()));
  }

  private static nameOf(font: FontFace): string {
    return [font.family, font.weight, font.style, font.unicodeRange].join("|");
  }

  public cover(): void {
    this.areas.set([new DOMRectReadOnly(0, 0, window.innerWidth, window.innerHeight)]);
  }

  public show(place: DOMRectReadOnly, takesFocus: boolean, from: DOMRectReadOnly | null = null): IOverlayLayerHold | null {
    if (this.open.length >= this.room)
      return null;
    this.styles.textContent = FrameOverlayLayerFixture.rules(t => !(t instanceof CSSFontFaceRule));
    const root = this.document.createElement("div");
    const inset = FrameOverlayLayerFixture.inset;
    root.style.cssText = `position: fixed; top: ${-inset}px; left: ${-inset}px; width: ${window.innerWidth}px; height: ${window.innerHeight}px; pointer-events: none;`;
    this.document.body.append(root);
    const hold = new LayerHoldFixture(root, place, takesFocus, from);
    this.holds.push(hold);
    return hold;
  }
}
