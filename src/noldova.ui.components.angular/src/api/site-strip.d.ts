/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { InputSignal } from "@angular/core";

/**
 * A mark of a site strip's item, `SiteStripItemComponent`, drawn as two
 * images, one for each mode, such as a product's logo in its own colors.
 */
export declare class SiteMark {
  /**
   * The file drawn in light mode.
   */
  public readonly light: string;

  /**
   * The file drawn in dark mode; the same file as `light` for a mark that
   * reads on both.
   */
  public readonly dark: string;

  /**
   * The files' own width, which with `height` sets the mark's proportions.
   */
  public readonly width: number;

  /**
   * The files' own height.
   */
  public readonly height: number;

  /**
   * The height the mark is drawn at, in rem; its width follows from the
   * files' proportions.
   */
  public readonly size: number;

  /**
   * Creates the mark.
   *
   * @param light The file for light mode.
   * @param dark The file for dark mode.
   * @param width The files' own width.
   * @param height The files' own height.
   * @param size The height it is drawn at, in rem; 1.5 when left out.
   */
  public constructor(light: string, dark: string, width: number, height: number, size?: number);
}

/**
 * A strip of names, `nol-site-strip`, such as the tools a product works with,
 * under a page's hero: a short muted level-2 title, the
 * `nol-site-strip-item` elements projected into it in a centred row that
 * wraps, and an optional muted note under them, such as a trademark notice.
 * Below 47.5rem the names close up and draw smaller. It needs the site parts'
 * styles, `styles/site.css`.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteMark, SiteStripComponent, SiteStripItemComponent } from "@noldova/ui.components.angular/site";
 *
 * @Component({
 *   selector: "nol-home-strip",
 *   imports: [SiteStripComponent, SiteStripItemComponent],
 *   template: `
 *     <nol-site-strip title="Works with" headingId="strip-title" note="Names belong to their owners.">
 *       <nol-site-strip-item name="Git" mask="/assets/git.svg" />
 *       <nol-site-strip-item name="Agent" [mark]="agent" />
 *     </nol-site-strip>
 *   `
 * })
 * export class HomeStripComponent {
 *   protected readonly agent: SiteMark = new SiteMark("/assets/agent-light.svg", "/assets/agent-dark.svg", 96, 96);
 * }
 * ```
 */
export declare class SiteStripComponent {
  /**
   * The title above the names.
   */
  public readonly title: InputSignal<string>;

  /**
   * The title's id, which names the strip's region.
   */
  public readonly headingId: InputSignal<string>;

  /**
   * The note under the names; null, the default, for none.
   */
  public readonly note: InputSignal<string | null>;
}

/**
 * A name of a site strip, `nol-site-strip-item`, placed in a
 * `nol-site-strip`: an optional mark, then the name. The mark is a mask, drawn
 * 1.5rem square in the name's color, or a pair of images, one for each mode;
 * for any other mark, such as an inline SVG, leave both unset and project it,
 * and it is drawn before the name. The mark is decorative, so it has no text
 * alternative.
 *
 * @example
 * ```html
 * <nol-site-strip-item name="Git" mask="/assets/git.svg" />
 * ```
 */
export declare class SiteStripItemComponent {
  /**
   * The name.
   */
  public readonly name: InputSignal<string>;

  /**
   * The file of a mark drawn as a mask in the name's color, so one file
   * serves both modes; null, the default, for none. It wins over `mark`.
   */
  public readonly mask: InputSignal<string | null>;

  /**
   * A mark drawn as an image for each mode, such as a logo in its own
   * colors; null, the default, for none.
   */
  public readonly mark: InputSignal<SiteMark | null>;
}
