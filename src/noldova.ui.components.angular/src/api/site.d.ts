/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { InputSignal, ModelSignal } from "@angular/core";
import type { ButtonVariant, FieldMessageComponent, IconButtonComponent, IconName } from "@noldova/ui.components.angular";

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
 * A card of a {@link SiteCardGridComponent}, `nol-site-card`, an `article`:
 * an optional row with a Material Symbols icon in the accent color and an
 * index such as `01` in the monospace font, a title, a muted paragraph and
 * any content projected after it, such as a small picture of the feature.
 * It draws on the panel color with a border and the site parts' radius.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteCardComponent, SiteCardGridComponent } from "@noldova/ui.components.angular/site";
 *
 * @Component({
 *   selector: "nol-features",
 *   imports: [SiteCardComponent, SiteCardGridComponent],
 *   template: "<nol-site-card-grid><nol-site-card icon=\"forum\" index=\"01\" title=\"One chat, every agent.\" text=\"Each agent reads the same chat.\" /></nol-site-card-grid>"
 * })
 * export class FeaturesComponent {}
 * ```
 */
export declare class SiteCardComponent {
  /**
   * The Material Symbols name of the icon at the card's top left; null, the
   * default, for none.
   */
  public readonly icon: InputSignal<IconName | null>;

  /**
   * The short mark at the card's top right, such as `01`; null, the default,
   * for none. With neither an icon nor an index, the card starts with its
   * title.
   */
  public readonly index: InputSignal<string | null>;

  /**
   * The card's title, a level-3 heading; a line break in it starts a new line.
   */
  public readonly title: InputSignal<string>;

  /**
   * The paragraph under the title, in the muted color; null, the default, for
   * the content projected with the `nolSiteCardText` attribute, which then
   * takes the paragraph's place and style, such as a line holding markup of
   * its own. With neither, the card has no paragraph.
   */
  public readonly text: InputSignal<string | null>;
}

/**
 * A grid of {@link SiteCardComponent}s, `nol-site-card-grid`: as many
 * columns of at least 18rem as fit share each row, one column when the grid
 * is narrower.
 */
export declare class SiteCardGridComponent {
  /**
   * The columns on a wide screen, 75rem and wider, such as 4 for seven cards
   * set four and three; two columns on a tablet and one on a phone, below
   * 47.5rem, and the last card spans what its row leaves. Null, the default,
   * for as many 18rem columns as fit, up to three, a last card that would sit
   * alone on its row spanning the row; the default grid sizes its columns by
   * its own width, so it needs a definite width, as a block-level element has.
   */
  public readonly columns: InputSignal<number | null>;
}

/**
 * The closing call to action of a website's page, `nol-site-closing`: an
 * optional mark in a raised frame, an optional line in the monospace font and
 * the accent color, the level-2 title, an optional button and an optional text
 * link in the accent color, and the note under them, all centred. The note is
 * the content projected into it, such as a line and a wordmark; with none, it
 * takes no room. It keeps to the site's content width; below 47.5em its space
 * above and below narrows. It needs the site parts' styles, `styles/site.css`.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteAction, SiteClosingComponent } from "@noldova/ui.components.angular/site";
 *
 * @Component({
 *   selector: "nol-home-closing",
 *   imports: [SiteClosingComponent],
 *   template: "<nol-site-closing title=\"Ready when you are.\" headingId=\"closing-title\" [action]=\"download\">Free and open source.</nol-site-closing>"
 * })
 * export class HomeClosingComponent {
 *   protected readonly download: SiteAction = new SiteAction("Download", "/download/", "download");
 * }
 * ```
 */
export declare class SiteClosingComponent {
  /**
   * The file of the product's mark, drawn 2.3125rem square in a raised frame
   * over the rest; null, the default, for none. It is decorative, so it has no
   * text alternative.
   */
  public readonly mark: InputSignal<string | null>;

  /**
   * The mark to draw in dark mode in place of `mark`, such as a light glyph for
   * a dark one; `mark` in both modes when not bound.
   */
  public readonly markDark: InputSignal<string | null>;

  /**
   * The line above the title, drawn in capitals; null, the default, for
   * none.
   */
  public readonly eyebrow: InputSignal<string | null>;

  /**
   * The title, where each line break starts a new line; null, the default,
   * for the content projected with the `nolSiteClosingTitle` attribute, which
   * then fills the heading in its style, such as a title holding markup of its
   * own.
   */
  public readonly title: InputSignal<string | null>;

  /**
   * The title's id, which names the closing region.
   */
  public readonly headingId: InputSignal<string>;

  /**
   * The button under the title; null, the default, for none.
   */
  public readonly action: InputSignal<SiteAction | null>;

  /**
   * The text link beside the button, in the accent color, with its icon after
   * the label; null, the default, for none. Its variant is not used.
   */
  public readonly link: InputSignal<SiteAction | null>;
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
 * A website's footer, `nol-site-footer`, the page's `contentinfo` landmark: the
 * Noldova wordmark, with a product's name after it, linking home, an optional
 * line under it, a column of links for each {@link SiteLinkGroup}, the
 * columns sharing the row after the wordmark, and under them a notice and
 * any content projected after it. It draws on
 * the panel color with no border, and takes its width from the block it is
 * in, such as the page's body. Its content keeps to the site's
 * content width, a wider one for a documentation site. When the footer is
 * narrower than 48rem, as on a phone, the groups fall into two columns under
 * the wordmark.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteFooterComponent, SiteLink, SiteLinkGroup } from "@noldova/ui.components.angular/site";
 *
 * @Component({
 *   selector: "nol-page-footer",
 *   imports: [SiteFooterComponent],
 *   template: "<nol-site-footer wordmark=\"/noldova-wordmark.svg\" name=\"Example\" line=\"Build what you need.\" [groups]=\"groups\" />"
 * })
 * export class PageFooterComponent {
 *   protected readonly groups: readonly SiteLinkGroup[] = [new SiteLinkGroup("Product", [new SiteLink("Download", "/download")])];
 * }
 * ```
 */
export declare class SiteFooterComponent {
  /**
   * The URL of the Noldova wordmark's file, drawn as a mask in the text
   * color, so the site's own copy is used and the package ships none. It is
   * drawn in the file's own proportions, at the wordmark height.
   */
  public readonly wordmark: InputSignal<string>;

  /**
   * The URL of the wordmark's file for dark mode, such as a brand package's
   * `-on-dark` file beside the `-on-light` one passed as `wordmark`. When it
   * is bound, both files are drawn as they are, in their own colors, each in
   * its mode, as `icon` and `iconDark` are, in the box the mask fills; null,
   * the default, draws `wordmark` alone as a mask in the text color. Both
   * files share `wordmarkRatio`.
   */
  public readonly wordmarkDark: InputSignal<string | null>;

  /**
   * The wordmark file's width over its height, from its viewBox, which
   * reserves the wordmark's width before the file loads so nothing after it
   * moves; the Noldova wordmark's, 1333.817 / 201.396, when not bound. A site
   * that passes its own file passes that file's ratio.
   */
  public readonly wordmarkRatio: InputSignal<number>;

  /**
   * The product's name, drawn after the wordmark, such as `Example`, which
   * names the lockup's link `Example home`; null, the default, draws the
   * wordmark alone, its link named `Noldova home`.
   */
  public readonly name: InputSignal<string | null>;

  /**
   * Where the wordmark links; `/` when not bound.
   */
  public readonly homeHref: InputSignal<string>;

  /**
   * The lockup link's accessible name, such as `Example home`; null, the
   * default, names it from `name`, or `Noldova home` without one. A site that
   * draws its own wordmark passes no `name` and names the link here.
   */
  public readonly homeLabel: InputSignal<string | null>;

  /**
   * The product's icon, drawn before the wordmark as in the header's lockup, as high as the wordmark and as wide as its file's proportions make it, in `iconRatio`'s proportions until it loads, and 0.75rem from it; none when not bound. The image is decorative, so the link's name stays the product's home.
   */
  public readonly icon: InputSignal<string | null>;

  /**
   * The icon to draw in dark mode in place of `icon`; `icon` in both modes when not bound.
   */
  public readonly iconDark: InputSignal<string | null>;

  /**
   * The icon file's width over its height, from its viewBox, which reserves the icon's width before the file loads so the wordmark and everything after it don't move; 1, a square, when not bound. A site that passes a wide icon passes its file's ratio.
   */
  public readonly iconRatio: InputSignal<number>;

  /**
   * The wordmark's size, as in the header: `SiteWordmarkSize.Small`, the
   * default, or `SiteWordmarkSize.Large` for a product's own wordmark.
   */
  public readonly wordmarkSize: InputSignal<SiteWordmarkSize>;

  /**
   * A short line under the wordmark, such as what the product does, its
   * line breaks kept; null, the default, for none. The notice follows it,
   * 3.5rem lower.
   */
  public readonly line: InputSignal<string | null>;

  /**
   * The link groups, one titled column each, in this order; a group is a
   * navigation landmark named by its title.
   */
  public readonly groups: InputSignal<readonly SiteLinkGroup[]>;

  /**
   * The notice at the bottom, as plain text; null, the default, says
   * `© <year>` and Noldova's logo, linking to https://noldova.com as
   * Noldova at the page's stage, as `SiteStageService.address` gives it.
   */
  public readonly notice: InputSignal<string | null>;

  /**
   * A line of fine print, such as a trademark notice, as plain text, drawn
   * as its own row under everything else at 0.6rem
   * (`--nol-site-footer-fine-print`) in `text-faint`; null, the default, for
   * none.
   */
  public readonly finePrint: InputSignal<string | null>;

  /**
   * Whether the content keeps to the wider width of a documentation site;
   * false, the default, keeps to the site's content width.
   */
  public readonly wide: InputSignal<boolean>;
}

/**
 * A website's header, `nol-site-header`, the page's `banner` landmark, which
 * stays at the top as the page scrolls: the Noldova wordmark, with a
 * product's name after it, linking home, an optional version, the site's
 * links, a search field projected with {@link SiteSearchDirective}, social
 * links, the theme switch and an optional Download button. It has no border.
 * It takes its width from the block it is in, such as the page's body, and
 * lays itself out by that width, never by its content's.
 *
 * The theme switch offers Light, Dark and System, saves the choice in
 * `localStorage` under `noldova-theme` as `light`, `dark` or `system`, and
 * sets `data-nol-theme-mode` on the root element, or removes it for System;
 * with nothing saved it follows the system. It applies the saved choice
 * once it renders. The package ships no head script: each site sets
 * `data-nol-theme-mode` from `noldova-theme` the same way in a script in its
 * own head, which runs before the page renders, so the page never flashes
 * the other theme. Prerendered, the switch checks no choice, since it can't
 * read the saved one, and until the page hydrates it draws as chosen the
 * one `data-nol-theme-mode` names, or System when it names none.
 *
 * When the header is narrower than 48rem, as on a phone, or wider but its
 * lockup, links and actions don't fit on one row with at least the links'
 * own gap between them, which it measures at any width and for any links,
 * the bar keeps the wordmark, Download, a search button when the site
 * projects a search, and a menu button. The search button opens the search below the bar, focused
 * on its field; the menu button opens the links, social links and theme
 * switch below it, with Download among them on a wide site. Opening one
 * closes the other, and Escape closes either and returns the focus to its
 * button; a tap outside the search closes it and leaves the focus where the
 * tap put it. Opening the menu moves the focus to its first link, and Tab
 * follows the parts in the order they are drawn at either width.
 *
 * Once the page scrolls under it, the header turns translucent, its panel
 * color 92% opaque over a blur of what is behind it, and opaque again back
 * at the top. It stays opaque with its menu or search open, when the
 * visitor asks for reduced transparency, and where the browser can't blur.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteHeaderComponent, SiteLink, SiteSocialLink } from "@noldova/ui.components.angular/site";
 *
 * @Component({
 *   selector: "nol-page-header",
 *   imports: [SiteHeaderComponent],
 *   template: "<nol-site-header wordmark=\"/noldova-wordmark.svg\" name=\"Example\" contentId=\"main\" [links]=\"links\" [social]=\"social\" downloadHref=\"/download\" />"
 * })
 * export class PageHeaderComponent {
 *   protected readonly links: readonly SiteLink[] = [new SiteLink("Features", "/features", true), new SiteLink("Docs", "/docs")];
 *   protected readonly social: readonly SiteSocialLink[] = [new SiteSocialLink("GitHub", "https://github.com/noldova-com", "/github.svg")];
 * }
 * ```
 */
export declare class SiteHeaderComponent {
  /**
   * The URL of the Noldova wordmark's file, drawn as a mask in the text
   * color, so the site's own copy is used and the package ships none. It is
   * drawn in the file's own proportions, at the wordmark height.
   */
  public readonly wordmark: InputSignal<string>;

  /**
   * The URL of the wordmark's file for dark mode, such as a brand package's
   * `-on-dark` file beside the `-on-light` one passed as `wordmark`. When it
   * is bound, both files are drawn as they are, in their own colors, each in
   * its mode, as `icon` and `iconDark` are, in the box the mask fills; null,
   * the default, draws `wordmark` alone as a mask in the text color. Both
   * files share `wordmarkRatio`.
   */
  public readonly wordmarkDark: InputSignal<string | null>;

  /**
   * The wordmark file's width over its height, from its viewBox, which
   * reserves the wordmark's width before the file loads so nothing after it
   * moves; the Noldova wordmark's, 1333.817 / 201.396, when not bound. A site
   * that passes its own file passes that file's ratio.
   */
  public readonly wordmarkRatio: InputSignal<number>;

  /**
   * The product's name, drawn after the wordmark, such as `Example`, which
   * names the lockup's link `Example home`; null, the default, draws the
   * wordmark alone, its link named `Noldova home`.
   */
  public readonly name: InputSignal<string | null>;

  /**
   * Where the wordmark links; `/` when not bound.
   */
  public readonly homeHref: InputSignal<string>;

  /**
   * The lockup link's accessible name, such as `UI Components docs home`;
   * null, the default, names it from `name`, as `Example home`, or
   * `Noldova home` without one. A site whose wordmark or icon already shows
   * the product's name passes no `name`, so the name isn't drawn twice, and
   * names the link here.
   */
  public readonly homeLabel: InputSignal<string | null>;

  /**
   * The wordmark's size: `SiteWordmarkSize.Small`, the default, for the
   * Noldova wordmark, or `SiteWordmarkSize.Large` for a product's own
   * wordmark.
   */
  public readonly wordmarkSize: InputSignal<SiteWordmarkSize>;

  /**
   * The product's icon, drawn in its own colors before the wordmark, as high as the wordmark and as wide as its file's proportions make it, in `iconRatio`'s proportions until it loads, and 0.75rem from it; none when not bound. The image is decorative, so the link's name stays the product's home.
   */
  public readonly icon: InputSignal<string | null>;

  /**
   * The icon to draw in dark mode in place of `icon`; `icon` in both modes when not bound.
   */
  public readonly iconDark: InputSignal<string | null>;

  /**
   * The icon file's width over its height, from its viewBox, which reserves the icon's width before the file loads so the wordmark and everything after it don't move; 1, a square, when not bound. A site that passes a wide icon passes its file's ratio.
   */
  public readonly iconRatio: InputSignal<number>;

  /**
   * A version drawn after the wordmark in small muted text, such as
   * `v0.0.9`; null, the default, for none.
   */
  public readonly version: InputSignal<string | null>;

  /**
   * Where the version links, such as its release notes; null, the default,
   * draws it as plain text.
   */
  public readonly versionHref: InputSignal<string | null>;

  /**
   * The site's links, in this order; the current page's link is marked
   * `aria-current="page"` and drawn strong.
   */
  public readonly links: InputSignal<readonly SiteLink[]>;

  /**
   * The social links, each an icon button with its label as accessible name
   * and tooltip.
   */
  public readonly social: InputSignal<readonly SiteSocialLink[]>;

  /**
   * Where the Download button links; null, the default, draws no button.
   */
  public readonly downloadHref: InputSignal<string | null>;

  /**
   * The Download button's text; `Download` when not bound.
   */
  public readonly downloadLabel: InputSignal<string>;

  /**
   * Whether the bar keeps to the wider width of a documentation site, whose
   * phone menu holds the Download button; false, the default, keeps to the
   * site's content width.
   */
  public readonly wide: InputSignal<boolean>;

  /**
   * Whether the bar lets the page show through, blurred, once the page scrolls
   * under it; true, the default. False keeps it in the window's color, as a
   * documentation site's header, over text read for long, stays.
   */
  public readonly translucent: InputSignal<boolean>;

  /**
   * The id of the page's main content, which a skip link, shown when it has
   * the focus, leads to; null, the default, draws no skip link.
   */
  public readonly contentId: InputSignal<string | null>;

  /**
   * Whether the phone menu is open; false, the default. The menu button,
   * Escape and following a link in the menu change it, and a site sets it
   * false to close the menu, such as when its router moves to another page.
   * It has no effect while the header is at least 48rem wide, where it shows
   * no menu.
   */
  public readonly menuOpen: ModelSignal<boolean>;

  /**
   * Whether the phone search is open under the bar; false, the default. The
   * search button and Escape change it, and so does a tap outside a search
   * the search button opened; a search the site opens stays open until the
   * button or Escape closes it. Opening the menu closes it. It has no effect
   * while the header is at least 48rem wide, where the search shows in the
   * bar.
   */
  public readonly searchOpen: ModelSignal<boolean>;

  /**
   * Creates the header, which reads the page's scroll once it renders and on
   * each scroll of the window after. Angular creates it from its selector.
   */
  public constructor();
}

/**
 * A website's hero, `nol-site-hero`, the top of its home page: an optional
 * line in the monospace font and the accent color, the page's level-1
 * headline, its second line in the accent color, the side text beside it,
 * the calls to action under them and, under all of them, an optional shot of
 * the product, framed, in the theme the page shows. The side text is the
 * content projected into it, with an optional closing line under it in the
 * text color. It keeps to the site's content width. Below 68.75em the side
 * text narrows and below 47.5em it goes under the headline, without its
 * closing line; below 26.25em the actions stand one under another. It needs
 * the site parts' styles, `styles/site.css`.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteAction, SiteHeroComponent } from "@noldova/ui.components.angular/site";
 *
 * @Component({
 *   selector: "nol-home-hero",
 *   imports: [SiteHeroComponent],
 *   template: "<nol-site-hero eyebrow=\"Your agents. One team.\" title=\"Your AI agents,\" accent=\"working as one team.\" [actions]=\"actions\">Put your agents in the same chat.</nol-site-hero>"
 * })
 * export class HomeHeroComponent {
 *   protected readonly actions: readonly SiteAction[] = [new SiteAction("Download", "/download/", "download")];
 * }
 * ```
 */
export declare class SiteHeroComponent {
  /**
   * The line above the headline, drawn in capitals; null, the default, for
   * none.
   */
  public readonly eyebrow: InputSignal<string | null>;

  /**
   * The headline's first line.
   */
  public readonly title: InputSignal<string>;

  /**
   * The headline's second line, in the accent color; null, the default, for
   * none.
   */
  public readonly accent: InputSignal<string | null>;

  /**
   * The words under the side text, in the text color, where each line break
   * starts a new line; null, the default, for none. A phone leaves them out.
   */
  public readonly closing: InputSignal<string | null>;

  /**
   * The headline's id, which names the hero's region;
   * `nol-site-hero-title` when not bound.
   */
  public readonly titleId: InputSignal<string>;

  /**
   * The calls to action under the headline, in order; none by default.
   */
  public readonly actions: InputSignal<readonly SiteAction[]>;

  /**
   * The shot of the product under the hero; null, the default, for none.
   */
  public readonly shot: InputSignal<SiteShot | null>;

  /**
   * The shot's id, so that a link such as `/#product` leads to it; null, the
   * default, for none.
   */
  public readonly shotId: InputSignal<string | null>;
}

/**
 * A link of the site's header, `SiteHeaderComponent`, or of a `SiteLinkGroup`.
 */
export declare class SiteLink {
  /**
   * The text the link shows.
   */
  public readonly label: string;

  /**
   * Where the link leads.
   */
  public readonly href: string;

  /**
   * Whether the link leads to the current page, which marks it
   * `aria-current="page"`; false, the default.
   */
  public readonly isCurrent: boolean;

  /**
   * The address of an SVG drawn before the label in the link's color, such as
   * a brand's mark on a footer link to it; null, the default, for none. The
   * header's links draw no icon.
   */
  public readonly icon: string | null;

  /**
   * Whether a footer link with an icon draws the icon alone, its label then
   * naming the link for assistive technology and as its tooltip, such as X
   * beside its mark; false, the default, draws the label after the icon.
   * A link with no icon always draws its label.
   */
  public readonly isIconOnly: boolean;

  /**
   * Creates the link.
   *
   * @param label The text it shows.
   * @param href Where it leads.
   * @param isCurrent Whether it leads to the current page; false when left out.
   * @param icon The address of an SVG drawn before the label; none when left out.
   * @param isIconOnly Whether a footer link draws its icon alone; false when left out.
   */
  public constructor(label: string, href: string, isCurrent?: boolean, icon?: string | null, isIconOnly?: boolean);
}

/**
 * A titled column of links in the site entry's footer, `SiteFooterComponent`.
 */
export declare class SiteLinkGroup {
  /**
   * The column's title, which also names its navigation landmark.
   */
  public readonly title: string;

  /**
   * The column's links, in this order.
   */
  public readonly links: readonly SiteLink[];

  /**
   * Creates the group.
   *
   * @param title The column's title.
   * @param links Its links, in order.
   */
  public constructor(title: string, links: readonly SiteLink[]);
}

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

/**
 * Marks the search field projected into a {@link SiteHeaderComponent}, which
 * draws it before the social links, or under the bar while the phone search
 * is open, focusing it as the search opens.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteHeaderComponent, SiteSearchDirective } from "@noldova/ui.components.angular/site";
 *
 * @Component({
 *   selector: "nol-docs-header",
 *   imports: [SiteHeaderComponent, SiteSearchDirective],
 *   template: "<nol-site-header wordmark=\"/noldova-wordmark.svg\" [wide]=\"true\"><input nolSiteSearch type=\"search\" aria-label=\"Search\" /></nol-site-header>"
 * })
 * export class DocsHeaderComponent {
 * }
 * ```
 */
export declare class SiteSearchDirective {
  /**
   * Moves the focus to the marked field.
   */
  public focus(): void;
}

/**
 * A section of a website's page, `nol-site-section`: an optional line in the
 * monospace font and the accent color over its level-2 title, with an
 * optional muted line beside the title, at its foot, the section's content
 * projected under them and an optional shot of the product under that. It
 * keeps to the site's content width, with the site parts' space above and
 * below. Below 47.5em the copy goes under the title and its lines run
 * together. It needs the site parts' styles, `styles/site.css`.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteSectionComponent } from "@noldova/ui.components.angular/site";
 *
 * @Component({
 *   selector: "nol-workflow",
 *   imports: [SiteSectionComponent],
 *   template: "<nol-site-section eyebrow=\"One team. Your rules.\" title=\"Agents that work together.\" headingId=\"workflow-title\">...</nol-site-section>"
 * })
 * export class WorkflowComponent {}
 * ```
 */
export declare class SiteSectionComponent {
  /**
   * The line above the title, drawn in capitals; null, the default, for
   * none.
   */
  public readonly eyebrow: InputSignal<string | null>;

  /**
   * The section's title; a line break in it starts a new line.
   */
  public readonly title: InputSignal<string>;

  /**
   * The muted line beside the title. Each line break in it starts a new line
   * beside the title, and becomes a space below 47.5em. Null, the default, for
   * the content projected with the `nolSiteSectionCopy` attribute, which then
   * takes the copy's place and style, such as a line holding markup of its
   * own; each of its elements with the `nol-site-section-copy-line` class is
   * one of those lines. With neither, the section has no copy.
   */
  public readonly copy: InputSignal<string | null>;

  /**
   * The title's id, which names the section's region.
   */
  public readonly headingId: InputSignal<string>;

  /**
   * The section's id, so that a link can lead to it; null, the default, for
   * none.
   */
  public readonly sectionId: InputSignal<string | null>;

  /**
   * The shot of the product under the section's content, at its full width,
   * drawn as the hero draws its own; null, the default, for none.
   */
  public readonly shot: InputSignal<SiteShot | null>;
}

/**
 * The shot of a product a site's hero or section shows: a file for each
 * theme, each with an optional one at twice the size for sharper screens,
 * the files' size and their text alternative.
 */
export declare class SiteShot {
  /**
   * The light theme's file.
   */
  public readonly light: string;

  /**
   * The light theme's file at twice the size; null for none.
   */
  public readonly lightLarge: string | null;

  /**
   * The dark theme's file.
   */
  public readonly dark: string;

  /**
   * The dark theme's file at twice the size; null for none.
   */
  public readonly darkLarge: string | null;

  /**
   * The files' width in pixels, which, with their height, reserves the
   * shot's room before it loads.
   */
  public readonly width: number;

  /**
   * The files' height in pixels.
   */
  public readonly height: number;

  /**
   * What the shot shows, for those who can't see it.
   */
  public readonly alt: string;

  /**
   * Creates the shot.
   *
   * @param light The light theme's file.
   * @param dark The dark theme's file.
   * @param width The files' width in pixels.
   * @param height The files' height in pixels.
   * @param alt What the shot shows.
   * @param lightLarge The light file at twice the size; none when left out.
   * @param darkLarge The dark file at twice the size; none when left out.
   */
  public constructor(light: string, dark: string, width: number, height: number, alt: string, lightLarge?: string | null, darkLarge?: string | null);
}

/**
 * A social link of the site entry's header, `SiteHeaderComponent`, drawn as an icon button.
 */
export declare class SiteSocialLink {
  /**
   * The link's accessible name and tooltip, such as `GitHub`.
   */
  public readonly label: string;

  /**
   * Where the link leads.
   */
  public readonly href: string;

  /**
   * The URL of the icon's file, drawn as a mask in the link's color, so the
   * site's own copy is used and the package ships no third-party logo.
   */
  public readonly icon: string;

  /**
   * Creates the social link.
   *
   * @param label Its accessible name and tooltip.
   * @param href Where it leads.
   * @param icon The URL of its icon's file.
   */
  public constructor(label: string, href: string, icon: string);
}

/**
 * The stage a Noldova site is served at, told from the page's host by
 * `SiteStageService`.
 */
export declare enum SiteStage {
  /**
   * The public site, such as `example.noldova.com`, and every host that
   * names no stage, the prerender's and a local server's included.
   */
  Production = "Production",

  /**
   * The sandbox: a host whose label just before `noldova.com` or
   * `noldova.dev` is `sandbox`, such as `example.sandbox.noldova.com` or
   * `sandbox.noldova.com`.
   */
  Sandbox = "Sandbox",

  /**
   * Staging: a host whose label just before `noldova.com` or `noldova.dev`
   * is `staging`, such as `example.staging.noldova.com`.
   */
  Staging = "Staging"
}

/**
 * Gives a link to another Noldova site at the stage the page is served at,
 * so that the sandbox's and staging's sites lead to the sandbox's and
 * staging's, while production's lead to production. A site is prerendered
 * once and served at every stage, so the stage is told in the browser, from
 * the page's host; the prerendered page holds the production addresses,
 * and the browser binds them at the page's stage. The service is provided
 * in the root.
 *
 * @example
 * ```ts
 * import { Component, inject } from "@angular/core";
 * import { SiteLink, SiteStageService } from "@noldova/ui.components.angular/site/stage";
 *
 * @Component({
 *   selector: "app-docs-link",
 *   template: `<a [href]="docs.href">{{ docs.label }}</a>`
 * })
 * export class DocsLinkComponent {
 *   protected readonly docs: SiteLink = inject(SiteStageService).link(new SiteLink("Docs", "https://example.noldova.dev"));
 * }
 * ```
 */
export declare class SiteStageService {
  /**
   * The stage the page is served at, from its host.
   */
  public readonly stage: SiteStage;

  /**
   * Gives an address at the page's stage. At the sandbox or staging, an
   * absolute address on `noldova.com` or `noldova.dev` that names no stage
   * gets the stage's label just before that domain, keeping its path, query
   * and fragment, and comes back as the URL standard writes it, such as
   * `https://example.sandbox.noldova.dev/` for `https://example.noldova.dev`.
   * Every other address, and every address at production, comes back
   * unchanged: a relative one, one on another domain or with no host,
   * such as a `mailto:` address, and one that names a stage already.
   *
   * @param href The address, as production writes it.
   * @returns The address at the page's stage.
   */
  public address(href: string): string;

  /**
   * Gives a link at the page's stage: its address from `address`, its
   * label, current mark and icon kept.
   *
   * @param link The link, as production writes it.
   * @returns A new link at the page's stage.
   */
  public link(link: SiteLink): SiteLink;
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

/**
 * The size of the wordmark of the site entry's header and footer, `SiteHeaderComponent` and `SiteFooterComponent`.
 */
export declare enum SiteWordmarkSize {
  /**
   * The wordmark height, `--nol-site-wordmark`, 0.8125rem, for the Noldova
   * wordmark beside a product's name; the default.
   */
  Small = "Small",

  /**
   * A product's own wordmark, as high as one in the proportions 1335.64 by
   * 201.396 is when 9.125rem wide, 8.25rem in a header at most 47.5rem wide
   * and 7rem in one at most 22.5rem wide.
   */
  Large = "Large"
}

/**
 * A one-line text field with an {@link IconButtonComponent} inside it, at its
 * end, such as a folder field's Choose folder button: `nol-text-field-box`
 * holds an `input[nol-text-field]` and then the icon button, as its direct
 * children. The box takes the field's width, and the input fills it with its
 * own border, colors, focus, invalid and disabled looks; the button sits
 * inside the input's border at its end, centered on its line, its hover fill
 * as far from the field's end as from its top, and the input's text stops
 * the field padding before the button's target. The button comes
 * after the input by keyboard, and while it has keyboard focus the field
 * shows its focus border, or its focus outline under forced colors. The
 * owner names the button and disables it along with the input. In place of
 * the button, the box can hold muted text at its end, a
 * {@link TextFieldEndDirective}. With its `icon`, the box also shows a
 * decorative glyph inside the input's border at its start.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { IconButtonComponent, TextFieldBoxComponent, TextFieldComponent } from "@noldova/ui.components.angular";
 *
 * @Component({
 *   selector: "nol-profile-folder",
 *   imports: [IconButtonComponent, TextFieldBoxComponent, TextFieldComponent],
 *   template: `
 *     <nol-text-field-box>
 *       <input nol-text-field aria-label="Profile folder" />
 *       <button type="button" nol-icon-button icon="folder_open" label="Choose folder"></button>
 *     </nol-text-field-box>
 *   `
 * })
 * export class ProfileFolderComponent {}
 * ```
 */
export declare class TextFieldBoxComponent {
  /**
   * The Material Symbols name of a glyph the field shows inside its border at
   * its start, such as `search` for a search field; null when not bound, or
   * empty, which shows none. The glyph is 1rem, centred on the field's line
   * and the field padding from its border, in the theme's muted text color;
   * the input's text starts the theme's `space-2` step after it, and the
   * field keeps its height, border, focus look and width. Without a button or
   * end text, the text runs to the field padding at the field's end; with end
   * text, the typed text still keeps its 4rem. The glyph is decorative: it is
   * hidden from assistive technology, so the input keeps the name its owner
   * gives it, and it takes no pointer, so a click on it reaches the input.
   * It dims with a disabled input, and is `GrayText` under forced colors
   * then. In a right-to-left layout it is at the right.
   */
  public readonly icon: InputSignal<IconName | null>;

  /**
   * Creates the box, which Angular does for each `nol-text-field-box`
   * element; while the box holds a {@link TextFieldEndDirective} text, it
   * measures the text's width so the input's text stops before it.
   *
   * @example
   * ```ts
   * import { Component } from "@angular/core";
   * import { TextFieldBoxComponent, TextFieldComponent, TextFieldEndDirective } from "@noldova/ui.components.angular";
   *
   * @Component({
   *   selector: "nol-provider-name",
   *   imports: [TextFieldBoxComponent, TextFieldComponent, TextFieldEndDirective],
   *   template: `
   *     <nol-text-field-box>
   *       <input nol-text-field aria-label="Provider name" aria-describedby="provider-name-shown" />
   *       <span id="provider-name-shown" nolTextFieldEnd>Shown as Work</span>
   *     </nol-text-field-box>
   *   `
   * })
   * export class ProviderNameComponent {}
   * ```
   */
  public constructor();
}

/**
 * The kit's text field, `input[nol-text-field]`, which styles a native input
 * and leaves its value, events and validation to it. The input needs an
 * accessible name, and `aria-invalid="true"` gives it the error border, a
 * dashed `CanvasText` border twice as wide under forced colors; a
 * {@link FieldMessageComponent} below it explains the error.
 *
 * `textarea[nol-text-field]` is the same field on several lines, such as a
 * teammate's role: the same border, corners, colors, text, focus, invalid
 * and disabled looks, the field padding on every side, at least the field
 * height, its `rows` setting how many lines it shows, and resized only up
 * and down.
 *
 * @example
 * ```ts
 * import { Component, type WritableSignal, signal } from "@angular/core";
 * import { TextFieldComponent } from "@noldova/ui.components.angular";
 *
 * @Component({
 *   selector: "nol-notes-search",
 *   imports: [TextFieldComponent],
 *   template: "<input nol-text-field type=\"search\" aria-label=\"Search notes\" placeholder=\"Search notes\" [value]=\"query()\" (input)=\"search($event)\" />"
 * })
 * export class NotesSearchComponent {
 *   protected readonly query: WritableSignal<string> = signal("");
 *
 *   protected search(event: Event): void {
 *     if (event.target instanceof HTMLInputElement)
 *       this.query.set(event.target.value);
 *   }
 * }
 * ```
 */
export declare class TextFieldComponent {
  /**
   * The large size, for a one-line field that leads a site's page, such as a
   * docs site's search box: `--nol-site-field-height`, 3rem, at least, with
   * `--nol-site-field-padding`, 1rem, at each side, the site radius,
   * `--nol-site-radius`, and the site text, `--nol-site-text` on the
   * `--nol-site-line` line, from the site parts' properties in
   * `styles/site.css`, which `styles/kit.css` imports. Its border, colors,
   * focus, invalid, disabled and quiet looks stay the field's own; in a
   * {@link TextFieldBoxComponent} the glyph, button and end text keep their
   * places with its height and padding, the end text at its text size. On
   * several lines it takes the same padding on every side. False when not
   * bound.
   */
  public readonly large: InputSignal<boolean>;

  /**
   * The quiet look, for a search field in a site's header, such as a docs
   * site's: no visible border, its 1px width kept so the text and any glyph
   * stay where they are, the theme's `window` fill instead of `input`, and
   * its placeholder in `text-muted`, which keeps 4.5:1 on that fill; the focus, invalid and disabled looks are the field's own, so focus
   * shows the accent border. Under forced colors it is the plain field. A
   * leading search glyph comes from a {@link TextFieldBoxComponent}'s
   * `icon`; false when not bound.
   */
  public readonly quiet: InputSignal<boolean>;

  /**
   * Creates the field. Angular creates it from its selector. On several lines
   * it follows its text, at each input and after each render, and draws it
   * without kerning while it holds 500 or more characters in a row without a
   * space, so typing stays fast there; the kerning comes back once no run of
   * 250 is left.
   */
  public constructor();
}

/**
 * Muted text inside a one-line text field at its end, in place of a button,
 * such as a name field's `Shown as "Work · Agent"`: `nol-text-field-box`
 * holds an `input[nol-text-field]` and then the element marked
 * `nolTextFieldEnd`, as its direct children. The text ends the field padding
 * before the input's border, and the input's text stops the theme's
 * `space-2` step before it. Past the point where the typed text would have
 * less than 4rem, the text is
 * cut with an ellipsis, with no tooltip, so an owner whose end text can grow
 * long keeps the full text visible elsewhere. The owner gives the text an id
 * and names it in the input's `aria-describedby`, so it is read as the
 * field's description; the text takes no pointer, so a click reaches the
 * input.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { TextFieldBoxComponent, TextFieldComponent, TextFieldEndDirective } from "@noldova/ui.components.angular";
 *
 * @Component({
 *   selector: "nol-provider-name",
 *   imports: [TextFieldBoxComponent, TextFieldComponent, TextFieldEndDirective],
 *   template: `
 *     <nol-text-field-box>
 *       <input nol-text-field aria-label="Provider name" aria-describedby="provider-name-shown" />
 *       <span id="provider-name-shown" nolTextFieldEnd>Shown as "Work · Agent"</span>
 *     </nol-text-field-box>
 *   `
 * })
 * export class ProviderNameComponent {}
 * ```
 */
export declare class TextFieldEndDirective {
}
