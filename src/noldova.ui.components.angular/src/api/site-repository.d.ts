/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { InputSignal } from "@angular/core";
import type { ButtonVariant, IconName } from "@noldova/ui.components.angular";

/**
 * A call to action of a site hero, `SiteHeroComponent`, or a site
 * closing, `SiteClosingComponent`: a button link with its
 * label and an optional Material Symbols icon after it. A site repository,
 * `SiteRepositoryComponent`, and a site's questions,
 * `SiteQuestionsComponent`, draw it as a text link.
 */
export declare class SiteAction {
  /**
   * The text the button shows.
   */
  public readonly label: string;

  /**
   * Where the button leads.
   */
  public readonly href: string;

  /**
   * The Material Symbols name of the icon drawn after the label, such as
   * `download`; null for none.
   */
  public readonly icon: IconName | null;

  /**
   * The button's look: `ButtonVariant.Primary` for the main action,
   * `ButtonVariant.Secondary` for the others.
   */
  public readonly variant: ButtonVariant;

  /**
   * Creates the action.
   *
   * @param label The text it shows.
   * @param href Where it leads.
   * @param icon The icon after the label; none when left out.
   * @param variant The button's look; `ButtonVariant.Primary` when left out.
   */
  public constructor(label: string, href: string, icon?: IconName | null, variant?: ButtonVariant);
}

/**
 * A line of a site repository's card, `SiteRepositoryComponent`: a
 * Material Symbols glyph in the accent color, then its text.
 */
export declare class SiteFact {
  /**
   * The Material Symbols name of the glyph before the text, such as `code`.
   */
  public readonly glyph: IconName;

  /**
   * The line's text.
   */
  public readonly text: string;

  /**
   * Creates the line.
   *
   * @param glyph The glyph before the text.
   * @param text The line's text.
   */
  public constructor(glyph: IconName, text: string);
}

/**
 * A website's section on its open repository, `nol-site-repository`: an
 * optional line in the monospace font and the accent color, the level-2 title,
 * optional copy and an optional text link, beside a card tilted by a degree.
 * The card has a bar with the repository's name in the monospace font and an
 * optional badge, then the product's optional mark, a level-3 heading and the
 * facts, each after its glyph. Each column is at least 23rem wide; below
 * that, or below 47.5rem, the card stands straight under the copy. It needs
 * the site parts' styles, `styles/site.css`.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteAction, SiteFact, SiteRepositoryComponent } from "@noldova/ui.components.angular/site";
 *
 * @Component({
 *   selector: "nol-home-repository",
 *   imports: [SiteRepositoryComponent],
 *   template: "<nol-site-repository title=\"Built in the open.\" headingId=\"open-title\" name=\"noldova-com/product\" badge=\"Public\" heading=\"Read every line.\" [facts]=\"facts\" [link]=\"source\" />"
 * })
 * export class HomeRepositoryComponent {
 *   protected readonly facts: readonly SiteFact[] = [new SiteFact("code", "Apache 2.0"), new SiteFact("forum", "Issues welcome")];
 *   protected readonly source: SiteAction = new SiteAction("View on GitHub", "https://github.com/noldova-com", "arrow_outward");
 * }
 * ```
 */
export declare class SiteRepositoryComponent {
  /**
   * The line above the title, drawn in capitals; null, the default, for
   * none.
   */
  public readonly eyebrow: InputSignal<string | null>;

  /**
   * The title, where each line break starts a new line.
   */
  public readonly title: InputSignal<string>;

  /**
   * The title's id, which names the section's region.
   */
  public readonly headingId: InputSignal<string>;

  /**
   * The copy under the title, muted; null, the default, for none.
   */
  public readonly copy: InputSignal<string | null>;

  /**
   * The text link under the copy, in the accent color, with its icon after
   * the label; null, the default, for none. Its variant is not used.
   */
  public readonly link: InputSignal<SiteAction | null>;

  /**
   * The repository's name, in the card's bar, such as
   * `noldova-com/product`.
   */
  public readonly name: InputSignal<string>;

  /**
   * The badge at the bar's end, such as `Public`; null, the default, for
   * none.
   */
  public readonly badge: InputSignal<string | null>;

  /**
   * The file of the product's mark, drawn 2.75rem tall in its own
   * proportions above the heading; null, the default, for none. It is
   * decorative, so it has no text alternative.
   */
  public readonly mark: InputSignal<string | null>;

  /**
   * The mark to draw in dark mode in place of `mark`; `mark` in both modes
   * when not bound.
   */
  public readonly markDark: InputSignal<string | null>;

  /**
   * The card's heading, where each line break starts a new line.
   */
  public readonly heading: InputSignal<string>;

  /**
   * The card's lines under its heading, each after its glyph; none by
   * default.
   */
  public readonly facts: InputSignal<readonly SiteFact[]>;
}
