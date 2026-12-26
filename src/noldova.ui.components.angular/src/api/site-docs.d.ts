/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { InputSignal } from "@angular/core";

/**
 * A documentation site's shell, `nol-site-docs`, the one part around every
 * page: the site's header, a menu of its pages, a search over them, the page
 * the router shows, the page's sections under On this page, and the site's
 * footer. The site projects its `nol-site-header`, its `router-outlet` and,
 * when it has one, its `nol-site-footer`, each a direct child of the shell.
 *
 * It fills the window and takes its columns from the window's width. From
 * 48rem the menu stands beside the page, with the search over the page's
 * top as it scrolls; from 75rem the page's sections stand at its other side,
 * the one being read marked. Under 48rem a Pages button in a bar under the
 * header opens the menu, and choosing a page moves the focus to its title.
 * The header's menu and this one are never open together.
 *
 * The search reads the text of every page as the visitor types: a page whose
 * title or group has every word comes first, then one with a section heading
 * that does, then one whose text does. The arrow keys pick a result, Enter
 * opens it and Escape closes the list.
 *
 * A plain click on a link of the header or the footer to a page of the site
 * goes through the router, so the page changes without loading the site
 * again; any other link works as the browser's own.
 *
 * It needs `@angular/router`, an optional peer of the package, and the
 * styles `styles/site.css` and, after it, `styles/site-docs.css`.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { RouterOutlet } from "@angular/router";
 * import { SiteDocsComponent, SiteDocsGroup, SiteDocsPage } from "@noldova/ui.components.angular/site/docs";
 * import { SiteFooterComponent } from "@noldova/ui.components.angular/site/footer";
 * import { SiteHeaderComponent } from "@noldova/ui.components.angular/site/header";
 *
 * @Component({
 *   selector: "nol-example-docs",
 *   imports: [RouterOutlet, SiteDocsComponent, SiteFooterComponent, SiteHeaderComponent],
 *   template: `
 *     <nol-site-docs [groups]="groups" contentId="main">
 *       <nol-site-header wordmark="/noldova-wordmark.svg" name="Example" contentId="main" [translucent]="false" />
 *       <router-outlet />
 *       <nol-site-footer wordmark="/noldova-wordmark.svg" name="Example" />
 *     </nol-site-docs>
 *   `
 * })
 * export class ExampleDocsComponent {
 *   protected readonly groups: readonly SiteDocsGroup[] = [
 *     new SiteDocsGroup("Start", [new SiteDocsPage("Example", "", "Welcome."), new SiteDocsPage("Install", "install", "## Linux\n\nRun the installer.")])
 *   ];
 * }
 * ```
 */
export declare class SiteDocsComponent {
  /**
   * The site's pages in the groups the menu lists them in, in this order.
   * The first group, the one the site starts with, shows no heading; its
   * label still finds its pages in the search.
   */
  public readonly groups: InputSignal<readonly SiteDocsGroup[]>;

  /**
   * The id the shell gives the page's main content, the one the header's
   * `contentId` names, so its skip link leads there.
   */
  public readonly contentId: InputSignal<string>;

  /**
   * Creates the shell. Angular creates it from its selector.
   */
  public constructor();
}

/**
 * A group of a documentation site's pages in the menu of
 * {@link SiteDocsComponent}.
 */
export declare class SiteDocsGroup {
  /**
   * The group's name, its heading in the menu; each group of a site has a
   * name of its own.
   */
  public readonly label: string;

  /**
   * The group's pages, in the order the menu lists them.
   */
  public readonly pages: readonly SiteDocsPage[];

  /**
   * Creates the group.
   *
   * @param label Its name.
   * @param pages Its pages.
   */
  public constructor(label: string, pages: readonly SiteDocsPage[]);
}

/**
 * A page of a documentation site, which {@link SiteDocsComponent} lists and
 * searches and {@link SiteDocsPageComponent} draws.
 */
export declare class SiteDocsPage {
  /**
   * The page's title, its link in the menu and its level-1 heading.
   */
  public readonly title: string;

  /**
   * The page's route path, such as `install`; empty for the site's home.
   */
  public readonly path: string;

  /**
   * The page's text in Markdown, without its title. Its sections start at
   * `##`, and On this page lists those and the `###` ones under them.
   */
  public readonly text: string;

  /**
   * The page's address in the site, its path after a slash.
   */
  public get link(): string;

  /**
   * Creates the page.
   *
   * @param title Its title.
   * @param path Its route path.
   * @param text Its text in Markdown.
   */
  public constructor(title: string, path: string, text: string);
}

/**
 * A page of a documentation site, `nol-site-docs-page`: its title and its
 * text, drawn from Markdown, for {@link SiteDocsComponent} to show. The site
 * gives it to a route with the page and the site's address in the route's
 * data, and binds them with the router's `withComponentInputBinding()`; it
 * provides the Markdown parser with `provideMarkdown()`.
 *
 * A link to a page of the site opens through the router, and any other link
 * in a new tab. A link to another Noldova site keeps to the stage the page
 * is served at, as `SiteStageService` says. A picture under
 * `/screenshots/`, such as `/screenshots/window.png`, is drawn at half its
 * pixels, and in dark mode the site shows its `-dark` file,
 * `/screenshots/window-dark.png`, when there is one.
 *
 * @example
 * ```ts
 * import type { Routes } from "@angular/router";
 * import { SiteDocsPage, SiteDocsPageComponent } from "@noldova/ui.components.angular/site/docs";
 *
 * export const routes: Routes = [
 *   { path: "install", component: SiteDocsPageComponent, data: { page: new SiteDocsPage("Install", "install", "Run the installer."), siteHref: "https://docs.example.com/" } }
 * ];
 * ```
 */
export declare class SiteDocsPageComponent {
  /**
   * The page to draw.
   */
  public readonly page: InputSignal<SiteDocsPage>;

  /**
   * The site's own address with its closing slash, such as
   * `https://docs.example.com/`: the page's links that start with it lead to
   * the site's own pages.
   */
  public readonly siteHref: InputSignal<string>;
}
