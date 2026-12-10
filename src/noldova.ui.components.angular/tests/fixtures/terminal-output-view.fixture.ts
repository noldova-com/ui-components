/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { expect } from "vitest";

import { TerminalOutputComponent } from "../../src/app/components/terminal-output/terminal-output.component";
import { ThemeMode } from "../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../src/app/models/default-theme";
import { TerminalOutputLine } from "../../src/app/models/terminal-output-line";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "./dom-change.fixture";
import { DomFixture } from "./dom.fixture";
import { ForcedColorsFixture } from "./forced-colors.fixture";

@Component({
  imports: [TerminalOutputComponent],
  template: `<nol-terminal-output [lines]="lines()" [maxHeight]="maxHeight()" [style.width.rem]="width()" />`
})
class TerminalOutputHostComponent {
  public readonly lines = signal<readonly TerminalOutputLine[]>([]);
  public readonly maxHeight = signal<number | null>(null);
  public readonly width = signal(30);
}

export class TerminalOutputViewFixture {
  private readonly fixture: ComponentFixture<TerminalOutputHostComponent>;

  private constructor(fixture: ComponentFixture<TerminalOutputHostComponent>) {
    this.fixture = fixture;
  }

  public static async renderAsync(lines: readonly TerminalOutputLine[], look: ThemeMode | "forced colors" = ThemeMode.Light)
    : Promise<TerminalOutputViewFixture> {
    AppearanceFixture.apply(DefaultTheme.theme, look === ThemeMode.Dark ? ThemeMode.Dark : ThemeMode.Light);
    const rendered = new TerminalOutputViewFixture(TestBed.createComponent(TerminalOutputHostComponent));
    rendered.fixture.componentInstance.lines.set(lines);
    rendered.detectChanges();
    await DomChangeFixture.untilAsync(() => {
      rendered.detectChanges();
      expect(rendered.view().style.getPropertyValue("--nol-terminal-output-row")).not.toBe(String.empty);
      expect(rendered.spanOf("FAIL").getAttribute("style")).not.toContain("var(");
    });
    if (look === "forced colors") {
      await ForcedColorsFixture.activateAsync();
      await DomChangeFixture.untilAsync(() => {
        rendered.detectChanges();
        expect(rendered.spanOf("FAIL").getAttribute("style")).toContain("var(--nol-terminal-ansi-bright-red)");
      });
    }
    return rendered;
  }

  public static squeezed(texts: readonly string[]): string {
    return texts.join(String.empty).replaceAll(/\s/g, String.empty);
  }

  public static numberedLines(count: number): TerminalOutputLine[] {
    return Array.from({ length: count }, (_, i) => new TerminalOutputLine(`line ${String(i)}`));
  }

  public host(): HTMLElement {
    return DomFixture.host(this.fixture);
  }

  public view(): HTMLElement {
    return DomFixture.one(this.host(), "nol-terminal-output");
  }

  public body(): HTMLElement {
    return DomFixture.one(this.host(), ".nol-terminal-output-body");
  }

  public spans(): HTMLElement[] {
    return DomFixture.all(this.body(), "span");
  }

  public spanOf(text: string): HTMLElement {
    const found = this.spans().find(t => t.textContent === text);
    if (Object.isUndefined(found))
      throw new Error(`No run shows "${text}".`);
    return found;
  }

  public lineHeight(): number {
    return Number.parseFloat(getComputedStyle(this.body()).lineHeight);
  }

  public contentHeight(): number {
    const style = getComputedStyle(this.body());
    return this.body().getBoundingClientRect().height - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom);
  }

  public isAtEnd(): boolean {
    const body = this.body();
    return body.scrollHeight - body.clientHeight - body.scrollTop < 1;
  }

  public detectChanges(): void {
    this.fixture.detectChanges();
  }

  public change(lines: readonly TerminalOutputLine[], maxHeight: number | null = null, width: number = 30): void {
    this.fixture.componentInstance.lines.set(lines);
    this.fixture.componentInstance.maxHeight.set(maxHeight);
    this.fixture.componentInstance.width.set(width);
    this.detectChanges();
  }

  public xtermRow(): number {
    const style = getComputedStyle(this.body());
    const context = new OffscreenCanvas(1, 1).getContext("2d");
    if (Object.isNull(context))
      throw new Error("The page can't measure text.");
    context.font = `${style.fontSize} ${style.fontFamily}`;
    const metrics = context.measureText("W");
    const height = Math.ceil(metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent);
    return Math.floor(Math.ceil(height * devicePixelRatio) * 1.3) / devicePixelRatio;
  }

  public contrastsBelow(least: number): number[] {
    return this.spans().filter(t => t.textContent.trim().length > 0).map(t => this.contrastOf(t)).filter(t => t < least);
  }

  public contrastOf(span: HTMLElement): number {
    const style = getComputedStyle(span);
    const behind = style.backgroundColor === "rgba(0, 0, 0, 0)" ? getComputedStyle(this.body()).backgroundColor : style.backgroundColor;
    return AppearanceFixture.contrast(style.color, behind);
  }
}
