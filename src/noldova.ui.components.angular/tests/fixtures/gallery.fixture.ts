/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Component, type Type } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { GalleryComponent } from "../../src/app/components/gallery/gallery.component";
import { GalleryResources } from "../../src/app/components/gallery/gallery-resources";
import { GalleryContentComponent } from "../../src/app/components/gallery/gallery-content.component";
import { GalleryFormsComponent } from "../../src/app/components/gallery/gallery-forms.component";
import { GalleryNavigationComponent } from "../../src/app/components/gallery/gallery-navigation.component";
import { GalleryOverlaysComponent } from "../../src/app/components/gallery/gallery-overlays.component";
import { GalleryTokens } from "../../src/app/components/gallery/gallery-tokens";
import { ThemeMode } from "../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../src/app/models/default-theme";
import type { Theme } from "../../src/app/models/theme";
import { CodeHighlighter } from "../../src/app/services/code-highlighter";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomFixture } from "./dom.fixture";
import { NativeElementHolderFixture } from "./native-element-holder.fixture";

@Component({
  selector: "nol-gallery-forms",
  template: ""
})
class FormsStandInComponent {
}

@Component({
  selector: "nol-gallery-navigation",
  template: ""
})
class NavigationStandInComponent {
}

@Component({
  selector: "nol-gallery-overlays",
  template: ""
})
class OverlaysStandInComponent {
}

@Component({
  selector: "nol-gallery-content",
  template: ""
})
class ContentStandInComponent {
}

// A section of the kit's gallery and the empty stand-in a test renders in its place.
class KitSection {
  public readonly section: Type<unknown>;
  public readonly standIn: Type<unknown>;

  public constructor(section: Type<unknown>, standIn: Type<unknown>) {
    this.section = section;
    this.standIn = standIn;
  }
}

export class GalleryFixture {
  private static readonly KIT_SECTIONS: readonly KitSection[] = [
    new KitSection(GalleryFormsComponent, FormsStandInComponent),
    new KitSection(GalleryNavigationComponent, NavigationStandInComponent),
    new KitSection(GalleryOverlaysComponent, OverlaysStandInComponent),
    new KitSection(GalleryContentComponent, ContentStandInComponent)
  ];

  public static readonly kitSections: readonly Type<unknown>[] = GalleryFixture.KIT_SECTIONS.map(t => t.section);

  public static standInForTheKitSections(...kept: readonly Type<unknown>[]): void {
    TestBed.overrideProvider(GalleryTokens.kitSections, { useValue: GalleryFixture.KIT_SECTIONS.map(t => kept.includes(t.section) ? t.section : t.standIn) });
  }

  public static standInForTheCodeHighlighter(): void {
    TestBed.overrideProvider(CodeHighlighter, { useValue: { languageNamed: () => null, tokens: () => [], tokensAsync: () => Promise.resolve([]) } });
  }

  public static async showAsync(themes: readonly Theme[] = AppearanceFixture.themes, modes: readonly ThemeMode[] | null = null): Promise<ComponentFixture<GalleryComponent>> {
    const fixture = TestBed.createComponent(GalleryComponent);
    fixture.componentRef.setInput("themes", themes);
    if (!Object.isNull(modes))
      fixture.componentRef.setInput("modes", modes);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  public static showScopeAsync(): Promise<ComponentFixture<GalleryComponent>> {
    return GalleryFixture.showAsync([DefaultTheme.theme], [ThemeMode.Light]);
  }

  public static async showSectionAsync<T>(section: Type<T>): Promise<ComponentFixture<T>> {
    AppearanceFixture.apply();
    const fixture = TestBed.createComponent(section);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  public static async showSectionsAsync(sections: readonly Type<unknown>[], themes: readonly Theme[] = AppearanceFixture.themes): Promise<ComponentFixture<GalleryComponent>> {
    GalleryFixture.standInForTheKitSections();
    const shown = TestBed.createComponent(GalleryComponent);
    shown.componentRef.setInput("themes", themes);
    shown.componentRef.setInput("sections", sections);
    shown.detectChanges();
    await shown.whenStable();
    return shown;
  }

  public static async renderAsync(host: Type<unknown>): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(host);
    fixture.detectChanges();
    await fixture.whenStable();
    return DomFixture.host(fixture);
  }

  public static stateOf(element: Element): string | null {
    return element.getAttribute(GalleryResources.stateAttribute);
  }

  // The color of a scope's frame, then of its title and each specimen's name.
  public static textColors(frame: HTMLElement): string[] {
    return [frame, ...frame.querySelectorAll(".nol-gallery-scope-title, .nol-gallery-specimen-name")].map(t => getComputedStyle(t).color);
  }

  public static textToken(element: HTMLElement): string {
    return getComputedStyle(element).getPropertyValue("--nol-text");
  }

  public static specimenLabel(section: Element): string {
    return section.querySelector(".nol-gallery-specimen")?.getAttribute("aria-label") ?? "";
  }

  public static hasLongText(section: Element): boolean {
    return !Object.isNull(section.querySelector(".nol-gallery-specimen-long nol-gallery-cell[aria-label=\"Long text\"]"));
  }

  // Whether a scope shows a control: an element of its type, or an object of it that a component holds in a signal.
  public static isShown(type: unknown, placed: ReadonlySet<unknown>, held: readonly unknown[]): boolean {
    return placed.has(type) || (Object.isFunction(type) && held.some(t => t instanceof type));
  }

  public static frames(fixture: ComponentFixture<GalleryComponent>): readonly HTMLElement[] {
    return DomFixture.all(DomFixture.host(fixture), ".nol-gallery-scope-frame");
  }

  public static colorOf(parent: HTMLElement, property: string, value: string): string {
    const probe = document.createElement("span");
    probe.style.setProperty(property, value);
    parent.append(probe);
    const color = getComputedStyle(probe).getPropertyValue(property);
    probe.remove();
    return color;
  }

  public static busyControls(root: unknown): readonly HTMLElement[] {
    return DomFixture.all(DomFixture.host(new NativeElementHolderFixture(root)), "[aria-busy=\"true\"]");
  }

  public static expectSpinnerCentred(control: HTMLElement): void {
    const ring = DomFixture.one(control, ":scope > nol-spinner .nol-spinner-ring, :scope > :is(.nol-button-face, .nol-icon-button-face) > nol-spinner .nol-spinner-ring");
    const [box, turning] = [control.getBoundingClientRect(), ring.getBoundingClientRect()];

    AppearanceFixture.expectPixels(turning.left + turning.width / 2, box.left + box.width / 2);
    AppearanceFixture.expectPixels(turning.top + turning.height / 2, box.top + box.height / 2);
    expect(getComputedStyle(ring).borderTopColor).toBe(getComputedStyle(control).color);
  }
}
