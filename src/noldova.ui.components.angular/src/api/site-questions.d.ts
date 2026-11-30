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
 * A question of a site's questions, `nol-site-question`, placed in a
 * `nol-site-questions`: a row that opens its answer below it, with a chevron
 * at its end that turns up while it is open. Opening it closes the question
 * of the same list that was open. The answer is the content projected into
 * it, a block that can hold paragraphs, lists and links, its links drawn in
 * the accent color and underlined, and elements of the site's own, such as
 * a key name. It needs the site parts' styles, `styles/site.css`.
 *
 * @example
 * ```html
 * <nol-site-question question="Is it free?">Yes, and its code is <a href="https://github.com/noldova-com">on GitHub</a>.</nol-site-question>
 * ```
 */
export declare class SiteQuestionComponent {
  /**
   * The question; null, the default, for the content projected with the
   * `nolSiteQuestionText` attribute, which then fills the row in its style,
   * such as a question holding markup of its own.
   */
  public readonly question: InputSignal<string | null>;
}

/**
 * A website's questions and their answers, `nol-site-questions`: an optional
 * line in the monospace font and the accent color, the level-2 title, optional
 * copy and an optional text link on the left, and on the right half the
 * `nol-site-question` elements projected into it, which open one at a time.
 * The rows reach past the content's right and left edges by their inset, so
 * a question's text lines up with the content. Below 47.5rem the list stands
 * under the copy. It needs the site parts' styles, `styles/site.css`.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteAction, SiteQuestionComponent, SiteQuestionsComponent } from "@noldova/ui.components.angular/site";
 *
 * @Component({
 *   selector: "nol-home-questions",
 *   imports: [SiteQuestionComponent, SiteQuestionsComponent],
 *   template: `
 *     <nol-site-questions title="Questions" headingId="questions-title" [link]="start">
 *       <nol-site-question question="Is it free?">Yes.</nol-site-question>
 *       <nol-site-question question="Where does it run?">On Windows, macOS and Linux.</nol-site-question>
 *     </nol-site-questions>
 *   `
 * })
 * export class HomeQuestionsComponent {
 *   protected readonly start: SiteAction = new SiteAction("Get started", "/docs/", "arrow_outward");
 * }
 * ```
 */
export declare class SiteQuestionsComponent {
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
   * The title's id, which names the questions' region.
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
}
