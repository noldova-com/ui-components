/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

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
