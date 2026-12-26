# @noldova/ui.components.angular

Noldova's interface kit: the design tokens, the fonts and the Angular components that Noldova's products build their interfaces from.
Its public API is everything the package exports through its entries: `@noldova/ui.components.angular`, `@noldova/ui.components.angular/button`, `@noldova/ui.components.angular/code-block`, `@noldova/ui.components.angular/code-highlighting`, `@noldova/ui.components.angular/code-highlighting/worker`, `@noldova/ui.components.angular/gallery`, `@noldova/ui.components.angular/markdown`, `@noldova/ui.components.angular/site`, its part entries `@noldova/ui.components.angular/site/card`, `@noldova/ui.components.angular/site/closing`, `@noldova/ui.components.angular/site/footer`, `@noldova/ui.components.angular/site/header`, `@noldova/ui.components.angular/site/hero`, `@noldova/ui.components.angular/site/questions`, `@noldova/ui.components.angular/site/repository`, `@noldova/ui.components.angular/site/section` and `@noldova/ui.components.angular/site/strip`, its code block entry `@noldova/ui.components.angular/site/code-block`, its documentation site entry `@noldova/ui.components.angular/site/docs`, its stage entry `@noldova/ui.components.angular/site/stage`, `@noldova/ui.components.angular/symbols`, a Node.js tool that serves a site only the symbol glyphs it draws, as [KIT.md](../../documents/KIT.md#icons-a-site-subsets) says, `@noldova/ui.components.angular/testing`, its Node.js part `@noldova/ui.components.angular/testing/node`, and `@noldova/ui.components.angular/typography`.
Its type declarations carry the documentation of every export and public member, which editors show on hover and in completions.

## What an app needs

- A bundler that runs the Angular linker, such as the Angular CLI's application builder.
  The package holds partially compiled Angular code, and the linker finishes it in the app's build.
- TypeScript's `moduleResolution` set to `"bundler"`, `"node16"` or `"nodenext"` in the app's `tsconfig.json`.
  The kit's JavaScript and type declarations name each of the kit's own files with `.js`, such as `../resources.js`, so Node.js's own ES module resolution loads the kit too: code tested without a bundler, such as with `node --test`, imports it once it has imported `@angular/compiler`, which finishes the partially compiled components as they load.
- A browser no older than Chrome 112, Edge 112, Safari 16.5 or Firefox 117.
- Angular at the exact version the kit names: `@angular/core`, `@angular/common`, `@angular/forms` and `@angular/platform-browser`, which are its peer dependencies, and `@angular/cdk`, a dependency of the kit at its own exact version, since the CDK publishes its patches apart from Angular's, such as 22.3.0 with Angular 22.3.2 in 0.0.54.
  A documentation site also installs `@angular/router` at that version, an optional peer only `@noldova/ui.components.angular/site/docs` imports.
  The kit doesn't import forms or platform-browser itself, but `@angular/cdk` needs both, and each needs `@angular/common` at its own exact version.
  Without them among the kit's peers, npm picks their newest versions, which need a newer `@angular/common` than the kit's, and the install stops with `ERESOLVE`.
  `@angular/cdk` is a dependency rather than a peer for the same reason: as a peer, npm resolved its own peers before the kit's other peers, so installing the kit alone stopped with that `ERESOLVE`; as a dependency, it's resolved after them, and they satisfy its peers.
  An app that installs `@angular/cdk` itself names the kit's exact version, so npm keeps one copy.
  With any other version, npm nests a second copy under the kit, beside the app's, without a warning or an error, even when the kit names it as a peer as well.
  The kit's overlays, focus handling and other services from `@angular/cdk` then run from its copy, and the app's from the other: each copy has its own overlay container, so the app's overlays and the kit's can stack in the wrong order, and focus traps and keyboard handling between them can disagree.
  `npm ls @angular/cdk` lists one copy when the versions match; an app checks it in its build, failing when it lists more than one.
- Angular's build tools at their newest patch for the kit's Angular, which they may publish apart from Angular's, such as `npm install --save-dev @angular/build@22.3.2 @angular/cli@22.3.2` with Angular 22.3.4.
  Until 1.0 the kit names exact versions, its Angular peers included, but for its context peers below, and a new kit version moves them to Angular's newest patch.
  When Angular's newest is ahead of the kit's, adding the build tools stops with `ERESOLVE`, even at the kit's version: their optional peers, such as `@angular/service-worker`, `@angular/platform-server` and `@angular/ssr`, resolve to Angular's newest, which needs a newer `@angular/core` than the kit's.
  An app then waits for the kit version that moves to Angular's newest patch.
  A kit version is released only while its Angular is Angular's newest patch: its release adds the build tools at the kit's version to a fresh install of the kit, and stops when they don't resolve.
- Exactly one copy each of `@noldova/context.core` and `@noldova/context.exceptions`, within the ranges the kit names, from npm, `https://registry.npmjs.org`.
  They are the kit's peer dependencies, which npm installs beside it.
  Each is a range from the version the kit builds and tests with to the next minor, `>=0.0.10 <0.1.0` today; from 1.0 it ends at the next major.
  So an app moves to a newer context release within the range without waiting for a kit release, while a release that may break the kit, the next minor below 1.0, stays outside it.
  Each night the repository builds and tests the kit with the newest context release inside the range.
  A second copy of the core fails when it loads, since both install the same members on `Object` and `String`, and a second copy of the exceptions splits `instanceof` checks between the two.
  Loading the core a second time in the same JavaScript realm fails the same way, so a test runner that evaluates installed packages again in one realm, such as Jest's `resetModules` or `isolateModules` over `node_modules`, fails on it.

## Lazy pages

An app keeps the kit's parts that only a lazy page uses, such as a route's `loadComponent`, out of its start, the first load of every page, only when its start never imports the main entry, `@noldova/ui.components.angular`.
The main entry exports every component, and when the start imports anything from it, the app's build puts in the start every part of the kit that any page uses, lazy or not.
Each entry's parts keep their strings in their own files, so a lazy page's parts add nothing to a start that doesn't use them.
So the start imports from entries that hold only what it needs, and a lazy page that shows the code block imports it from its own entry:

| Entry | What it exports |
|---|---|
| `@noldova/ui.components.angular/button` | The button, `ButtonComponent`, with `ButtonSize` and `ButtonVariant`. |
| `@noldova/ui.components.angular/typography` | The typography, `Typography` and `TypographyPainter`, with `TypographySizing` and `ThemeMode`. |
| `@noldova/ui.components.angular/site` | The website header and footer every Noldova website shares, `SiteHeaderComponent` (`nol-site-header`) and `SiteFooterComponent` (`nol-site-footer`), with their links, `SiteLink`, `SiteLinkGroup` and `SiteSocialLink`, and the search slot, `SiteSearchDirective`, which holds the site's search field, the quiet text field, `input[nol-text-field]` with `quiet`, in a `nol-text-field-box` whose `icon` is `search`; the text field, `TextFieldComponent`, whose `large` size suits a page's own search box, its box, `TextFieldBoxComponent`, and its end text, `TextFieldEndDirective`; and the page parts its pages share, `SiteHeroComponent` (`nol-site-hero`) with its `SiteAction`s and `SiteShot`, `SiteSectionComponent` (`nol-site-section`) and `SiteCardGridComponent` (`nol-site-card-grid`) with its `SiteCardComponent`s (`nol-site-card`), and `SiteClosingComponent` (`nol-site-closing`), `SiteStripComponent` (`nol-site-strip`) with its `SiteStripItemComponent`s (`nol-site-strip-item`) and their `SiteMark`s, `SiteRepositoryComponent` (`nol-site-repository`) with its `SiteFact`s, and `SiteQuestionsComponent` (`nol-site-questions`) with its `SiteQuestionComponent`s (`nol-site-question`), which need `styles/site.css`; and `SiteStageService`, which tells the page's `SiteStage`, sandbox, staging or production, from its host and gives a link to another Noldova site at that stage. A website's start, which shows them on every page, imports them from here; the header, the footer and the search slot come only from here, and their tooltips load their engine, with the Angular CDK, once they render, so the start holds none of it. |
| `@noldova/ui.components.angular/site/header`, `/site/footer`, `/site/hero`, `/site/section`, `/site/card`, `/site/closing`, `/site/strip`, `/site/repository` and `/site/questions` | One site part each, with the models its inputs take, the same classes as the site entry: the header with `SiteSearchDirective`, `SiteLink`, `SiteSocialLink` and `SiteWordmarkSize`; the footer with `SiteLinkGroup`, `SiteLink` and `SiteWordmarkSize`; the hero with `SiteAction` and `SiteShot`; the section with `SiteShot`; the card with its grid, `SiteCardGridComponent`; the closing with `SiteAction`; the strip with its item, `SiteStripItemComponent`, and `SiteMark`; the repository section with `SiteAction` and `SiteFact`; and the questions with their question, `SiteQuestionComponent`, and `SiteAction`. A website whose start shows only the header and footer imports them from their entries, and each lazy page imports its parts from theirs: when the start imports anything from the site entry, the app's build puts in the start every part it exports that any page uses, lazy or not. |
| `@noldova/ui.components.angular/site/docs` | A documentation site's shell, `SiteDocsComponent` (`nol-site-docs`), with its menu, its search and the list On this page, and its page, `SiteDocsPageComponent` (`nol-site-docs-page`), with the `SiteDocsGroup`s and `SiteDocsPage`s they take. It alone needs `@angular/router`, an optional peer of the package, so the site entry doesn't export them; the site loads `styles/site-docs.css` after `styles/site.css`. |
| `@noldova/ui.components.angular/site/stage` | `SiteStageService`, with the `SiteStage` it tells and the `SiteLink` its `link` takes, the same classes as the site entry. A website whose start shows only the header and footer imports the service from here beside their entries, since the site entry and the main entry would bring the page parts into its start. |
| `@noldova/ui.components.angular/code-block` | The code block, `CodeBlockComponent` (`nol-code-block`), with what an app binds on it: `ShellRunOutputDirective`, `ShellRun`, `ShellRunState` and `IShellRunOutputContext`; and `ClipboardWriter`, the same class as the main entry's, which the block's Copy writes through and the app provides. An app that imports the block and its writer from here alone ships neither KaTeX nor `markdown-it`, which the main entry's math and Markdown would bring as lazy chunks. |
| `@noldova/ui.components.angular/site/code-block` | A website's code block, `SiteCodeBlockComponent` (`nol-site-code-block`), the code-block entry's `CodeBlockComponent` with the same inputs, output, look and behavior, with what an app binds on it, `ShellRun` and `ShellRunState`, and `ClipboardWriter`, the same classes as the code-block entry's. Its toolbar's tooltips load their engine, with the Angular CDK's dialog, overlay and portal, once the block renders, as the site header's do, so a website's start that shows the block holds none of them; `CodeBlockComponent` keeps the engine in its app's start, since a lazy import of the engine that the main entry reaches would make the start of every app that imports from the main entry bigger. |

The code block, its toolbar and its tooltips then come in that page's chunk of the app's build.
The main entry exports the same classes too, but for the site's header, footer, search slot and code block, so an app's imports from it keep working.

```ts
// main.ts, the app's start
import { Typography, TypographyPainter } from "@noldova/ui.components.angular/typography";

TypographyPainter.paint(document.documentElement, new Typography());
```

```ts
// download-page.component.ts, a page a route loads lazily
import { Component } from "@angular/core";
import { CodeBlockComponent } from "@noldova/ui.components.angular/code-block";

@Component({
  selector: "app-download-page",
  imports: [CodeBlockComponent],
  template: `<nol-code-block language="bash" code="shasum -a 256 app.tar.gz" />`
})
export class DownloadPageComponent {}
```

## Code highlighting

The code block, `CodeBlockComponent`, shows its code plain unless the app turns on highlighting.
An app that shows colored code adds `provideCodeHighlighting()` from `@noldova/ui.components.angular/code-highlighting` to its application's providers once.
The highlighter and each language's grammar then load on first use, each from its own lazy chunk of the app's build.
An app that never adds it ships neither the highlighter nor any grammar, even when it uses the code block.
The Gallery, `GalleryComponent` from `@noldova/ui.components.angular/gallery`, colors its code blocks without it, so an app that shows the Gallery ships the highlighter.

```ts
import { type ApplicationConfig } from "@angular/core";
import { provideCodeHighlighting } from "@noldova/ui.components.angular/code-highlighting";

export const appConfig: ApplicationConfig = {
  providers: [provideCodeHighlighting()]
};
```

The first block of a language in a window can hold up one frame while its grammar loads and compiles, which shows in a streaming reply.
An app that streams code names its common languages in `preload`, as `provideCodeHighlighting({ preload: ["ts", "json", "bash"] })`.
Once the app's injector is created, the highlighter and then each of them load one by one, a step per idle callback of the browser, or every 100 milliseconds where there is none.
A step still runs on the main thread, so input that arrives during one waits for it; a language not named still loads on first use, as before.
The step that compiles a grammar, by tokenizing a short sample, still holds up one frame, since a grammar's first use costs far more than any later one: 150 milliseconds or more for TypeScript's, measured on Linux, of which the sample's first line alone takes 110 to 167, so no split of the sample brings each part under 34 milliseconds.
The engines of a page share the regular expressions they compile from the grammars, so a later highlighter, such as one a new view provides, compiles a grammar the page has already compiled in 2 to 3 milliseconds, against 39 to 47 for compiling it again, measured on Linux, Windows and macOS.
The page keeps every pattern its highlighters compiled for as long as it lives, a highlighter that is disposed of included, so a grammar is compiled once a page.
An app whose page must keep every frame short provides a highlighting worker, as below: `preload` then loads and compiles each grammar in the worker, and the page holds no frame for it while the worker runs.

An app can move the highlighting off the main thread into a worker of its own.
Its worker file calls `serveCodeHighlighting(self)` from `@noldova/ui.components.angular/code-highlighting/worker`, and the app adds `provideCodeHighlightingWorker` beside `provideCodeHighlighting()`, with a function that starts that file.
The `new Worker(new URL(...), { type: "module" })` call is in the app's own code, since Angular's application build bundles a worker only from there.

```ts
import { type ApplicationConfig } from "@angular/core";
import { provideCodeHighlighting, provideCodeHighlightingWorker } from "@noldova/ui.components.angular/code-highlighting";

export const appConfig: ApplicationConfig = {
  providers: [
    provideCodeHighlighting({ preload: ["ts", "json", "bash"] }),
    provideCodeHighlightingWorker(() => new Worker(new URL("./code-highlighting.worker", import.meta.url), { type: "module" }))
  ]
};
```

```ts
// code-highlighting.worker.ts
import { serveCodeHighlighting } from "@noldova/ui.components.angular/code-highlighting/worker";

serveCodeHighlighting(self);
```

The worker starts at the first code to color, or at the first idle callback for `preload`, and loads, compiles and tokenizes each grammar there; the page keeps the tokens and draws the colors.
Code that has no kept tokens shows plain until the worker answers, even in a language the worker has loaded, and code that grows, as a reply streams in, keeps the colors of the code it grew from until then.
The worker file holds every grammar the kit knows, about 1.8 MB before compression, because Angular's build leaves out the chunks a worker's lazy imports share; only the worker loads it.
A worker that can't start, fails, or says nothing within 10 seconds of its start is stopped and reported once to the app's `ErrorHandler` as a `CodeHighlightingException`, whose `cause` is the error the start threw, if it threw, and the page highlights from then on, as without one.
A grammar the worker fails to load is reported once, as a `CodeHighlightingException` whose `cause` is a clone of the worker's error, with its message and stack, and its code stays plain for 10 seconds, as on the page.

## Markdown

The message, `MessageComponent`, shows its text plain, as it was written, with its Markdown marks, unless the app turns on Markdown.
An app that shows messages adds `provideMarkdown()` from `@noldova/ui.components.angular/markdown` to its application's providers once.
The parser, `markdown-it`, then loads on first use, from its own lazy chunk of the app's build, and text shows plain, without its marks for bold text, code in a line and headings, until it has loaded.
An app whose first page shows messages adds `provideMarkdown({ preload: true })` instead, which loads it as the app starts, so the first message is drawn as Markdown at once.
An app that never adds it ships no Markdown parser, even when it uses the message.
An app that lays out its own message from the kit's parts draws its text with the markdown view, `MarkdownViewComponent` (`nol-markdown-view`) from the same entry point, which draws Markdown as the message does and takes the same provider.
The Gallery, `GalleryComponent` from `@noldova/ui.components.angular/gallery`, draws its messages' Markdown without it, so an app that shows the Gallery ships the parser.

```ts
import { type ApplicationConfig } from "@angular/core";
import { provideMarkdown } from "@noldova/ui.components.angular/markdown";

export const appConfig: ApplicationConfig = {
  providers: [provideMarkdown()]
};
```

## Time formats

The message, `MessageComponent`, and the permission card, `PermissionCardComponent`, write their times in the app's locale, and a message on a 24-hour clock with `twentyFourHour`.
An app that writes times in its own formats, such as a pattern its settings hold, gives the kit those formats with `provideTimeFormats` in its application's providers, so every message and card writes its times as the app's other panels do.
Its function runs once, in an injection context, and returns a signal of `TimeFormats`: `clock` writes the time of day, a message's time with the clock format and the time a card was decided or withdrawn today, and `full` writes the date with the time of day, a message's tooltip and name and that card's time on an earlier day.
A new value redraws every message and card already shown.
Without the provider, or for a format that is null, the kit writes the time as it does without it; a message's relative time, such as 2 minutes ago, is always the kit's own.

```ts
import { type ApplicationConfig, Injectable, type Signal, computed, inject, signal } from "@angular/core";
import { TimeFormats, provideTimeFormats } from "@noldova/ui.components.angular";

@Injectable({ providedIn: "root" })
export class Settings {
  public readonly twentyFourHour = signal(true);
}

function formatsOf(isTwentyFourHour: boolean): TimeFormats {
  const clock = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: !isTwentyFourHour });
  const full = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", hour12: !isTwentyFourHour });
  return new TimeFormats(t => clock.format(t), t => full.format(t));
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideTimeFormats((): Signal<TimeFormats> => {
      const settings = inject(Settings);
      return computed(() => formatsOf(settings.twentyFourHour()));
    })
  ]
};
```

## Testing

`@noldova/ui.components.angular/testing` holds the helpers the kit's own tests use, for an app's tests that run in a browser through Vitest.
Only this entry uses Vitest, so an app's bundle never takes it.
A product that uses this entry brings its own Vitest, at the version the kit tests with, 5.0.5.
The kit doesn't list Vitest among its dependencies or peers, so a product that doesn't use this entry never installs it.
Each helper's type declarations document it.

- `kitTestProviders`: the providers a component test starts from, with an error handler that rethrows and a clipboard double.
- `AppearanceFixture`: paints the document with a theme, a mode and a panel text size, and measures and compares what the kit paints.
- `FixtureTheme`: a complete second theme whose every value differs from the default theme's.
- `BrowserMatchersFixture`: checks in a setup file that Vitest's browser matchers loaded, and says why when they didn't.
- `KitStylesheetFixture`: loads the kit's stylesheet into the test page in a setup file and waits for its fonts; a face that fails to load fails it with the face, its source URL, the server's answer with its `Content-Length`, and what the page's own load of that URL got, where a short body shows as fewer bytes than that length.
- `MarkdownFixture`: loads the kit's Markdown parser into the test page in a setup file, so the first spec that shows Markdown doesn't wait for its import.
- `CodeHighlightingFixture`: for tests only, a provider, `sharedShiki`, that gives every `TestBed` of a test file one Shiki, so each grammar a code highlighter loads or preloads compiles once in the file, not in every test; and `isLanguageLoaded(injector, name)`, which tells whether the highlighter the injector's `provideCodeHighlighting` sets up has loaded a language, by any name or alias a code block takes, without loading anything, so a spec can check what it preloads.
- `PointerFixture`: hovers an element with the real pointer, finding it by a test id, which costs the same on a page of any size; hovering the element itself makes Vitest build a selector for it from the page around it, which takes seconds on a page as large as the Gallery. With `{ isForced: true }` it moves the pointer at once, without waiting for the element to be visible, still and enabled, about half of a move's time, for an element the test knows is laid out and still.
- `TooltipFixture`: a provider, `atOnce`, that opens a hovered anchor's tooltip, and a hovered link reference chip's card, at once, without the 500ms rest the pointer otherwise waits on its anchor, for tests that check what a tooltip shows rather than when.
- `ClipboardWriterFixture` and `ThrowingErrorHandler`: the clipboard double and the error handler that `kitTestProviders` provides.

`@noldova/ui.components.angular/testing/node` holds what an app's `vitest.config.mts` uses in Node.js, and loads in no browser.

- `ShortScreenshotNames`: Vitest's screenshot command, to give the browser configuration's `commands` as `__vitest_screenshot`, so a failed test whose full name is past the 255 bytes a file name may take still keeps its failure screenshot rather than losing it to `ENAMETOOLONG`.
  Such a name keeps its first 100 bytes, never cut inside a character, then a hyphen, 16 hexadecimal digits of its SHA-256 and its extension, so a path stays short enough to unpack anywhere, and the run prints `Screenshot of "<long file name>": <path>`; a name that fits stays as it is.
  It leans on two of Vitest's internal command names, `__vitest_screenshot` and the Playwright provider's `__vitest_takeScreenshot`, so an app that updates Vitest past the version the kit tests with checks its failure screenshots again.

## Themes

A theme gives the colors of its light and dark modes, its look values and the shapes of its controls, and the kit paints them as CSS custom properties.

- Every key is the name of the CSS custom property it gives without `--nol-`: the color key `panel` paints `--nol-panel`, and the look key `radius-small` gives `--nol-radius-small`.
  A look key is painted as `--nol-look-<key>`, such as `--nol-look-radius-small`, on the root or on an element the painter gives the class `nol-theme-scope`, and `styles/kit.css` gives `--nol-<key>` from it there, and again inside a part of a window that grows its sizes, a size times its `--nol-type-scale`, as below; components and apps read `--nol-<key>`.
- Keys have no other prefix and no aliases, and no key is both a color key and a look key.
- A color may fall back to one other color's key, read one level deep, when a theme leaves it out.
- A value the theme still lacks comes from the default theme.

## Text size in a part of a window

The kit's sizes follow the interface size, which the root's font size sets.
A part of a window that shows longer reading, such as a chat's history and its message box, can follow the message size instead: an element with the class `nol-type-scope` and `--nol-type-scale: var(--nol-message-scale)` grows every size of the kit inside it, its spaces, radii, controls, icons and text, in the proportions they have at the default sizes.

- `TypographyPainter.paint` paints `--nol-message-scale`, `Typography.messageScale`: the message size divided by the panel size, so 1 at the default sizes, where the part looks as it did without the class.
  It also paints `--nol-panel-scale`, the panel size divided by its default, 13, which inline code uses.
- A code block's text keeps the code size inside the part, while its spaces grow; inline code grows with the text around it, from the code size: the code size times the message size divided by the default message size, 13, whatever the interface size.
- What opens outside the part, such as menus, tooltips and dialogs in the overlay, and what sits beside it, such as the window's header and tabs, keeps the interface size.
- A theme's look values grow inside the part too, since the stylesheet gives each `--nol-<key>` from the painted `--nol-look-<key>` there; a look a theme gives as a list of sizes, such as a `tooltip-padding` of its own, stays as the theme gives it inside the part, since a list can't be multiplied, and the painter paints it once more for that as `--nol-look-fixed-<key>`.
  A theme's one size for a look the kit gives as a list or a formula of its own, such as a `reference-card-padding` of `8px`, grows as any size does; the painter paints it once more as `--nol-look-single-<key>`.
- A theme painted on an element inside the part grows by the part's scale as well, and takes none of the lists or sizes of a theme painted outside it; once erased, the element takes the part's sizes again.
  A look given as a formula of the kit's other sizes, such as the default theme's space beside a panel's content, `content-padding-inline`, made from the tab's inset and pill and the icon's size, grows once, wherever in the part the theme is painted: the painter points the formula at the sizes as they are outside the part, such as `--nol-look-tab-inset` for `--nol-tab-inset`, and the part grows the result.
  Outside the part, a formula also follows a `--nol-<key>` a page sets by itself on the root, such as `--nol-tab-inset`; inside the part it follows the theme's sizes only.
- Below a scale of 1, where the message size is smaller than the panel size, the pointer target and the compact button height keep their 24 pixels and the label and small text their 12 pixels; above it they grow.

```html
<section class="chat-history nol-type-scope" style="--nol-type-scale: var(--nol-message-scale)">
  <nol-message />
</section>
```

## License

The kit is licensed under the MIT License; the fonts, icons and libraries it includes or depends on keep their own licenses, which [the repository's README](https://github.com/noldova-com/ui-components#license) lists.
