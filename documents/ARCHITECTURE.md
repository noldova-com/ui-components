# UI Components architecture

**Scope:** The packages this repository builds, the parts of `@noldova/ui.components.angular`, the direction of the dependencies between them and the products that use them, and the code rules only this repository has.

## The packages

| Package | Folder | What it is |
|---|---|---|
| `@noldova/ui.components.angular` | `src/noldova.ui.components.angular` | The interface kit. |
| None, never published | `src/noldova.ui.components.angular.docs` | The docs site: a prerendered Angular app, built against the kit's source, with a page per component, its live examples and its API, as [DOCS-SITE.md](DOCS-SITE.md) says. |

## The parts of the kit

| Part | What it is |
|---|---|
| Design tokens | The named values interfaces use: colors, text roles, spacing, radii and component metrics. |
| Fonts | The typefaces the text roles name, kept in `assets/fonts` with their licenses. |
| Icons | The icon set the components and products draw from. |
| Components | The Angular components that products build their interfaces from. |
| Lazy pages | The entries an app's start imports instead of the main one, `@noldova/ui.components.angular/button`, `@noldova/ui.components.angular/typography` and, for a website, `@noldova/ui.components.angular/site` or, for a start that shows only the site's header and footer, their own entries, `@noldova/ui.components.angular/site/header` and `/site/footer`, with the stage service's, `/site/stage`, and the code block's and the other site parts', `@noldova/ui.components.angular/code-block` and `/site/hero`, `/site/section`, `/site/card`, `/site/closing`, `/site/strip`, `/site/repository` and `/site/questions`, which a lazy page imports; each exports the same classes as the main entry, so the parts only a lazy page uses come in its own chunk, but for the site's header, footer and search slot, which only the site entry and theirs export, the documentation site's shell and page, `SiteDocsComponent` and `SiteDocsPageComponent`, which only `/site/docs` exports, since they need `@angular/router`, and the site's code block, `SiteCodeBlockComponent`, which only `/site/code-block` exports: their tooltips import the tooltip's engine lazily, and a lazy import anywhere in the main entry's graph would split the engine out of every app's start. The Kit bundles check keeps the code block out of the start of such an app, the Angular CDK out of a website's, the tooltip's engine out of the start of an app that shows the site's code block, and the site's hero, sections, cards, closing, strip, repository section and questions out of the start of a website that shows only its header and footer there and takes the stage service from its entry. |
| Code highlighting | The highlighter and its grammars, which an app turns on with `provideCodeHighlighting()` from `@noldova/ui.components.angular/code-highlighting` and which then load lazily, or ahead while the page is idle for the languages it names in `preload`; with `provideCodeHighlightingWorker`, they load and tokenize in the app's worker, whose file calls `serveCodeHighlighting` from `@noldova/ui.components.angular/code-highlighting/worker` and holds every grammar, with no lazy import. The package declares no side effects, and the Kit bundles check keeps an app without the provider free of them. |
| Markdown | The parser of a message's text, `markdown-it`, which an app turns on with `provideMarkdown()` from `@noldova/ui.components.angular/markdown` and which then loads lazily, or as the app starts when it asks for that; without it a message shows its text plain. The same entry point exports the markdown view, `MarkdownViewComponent`, for an app that lays out its own message. The Kit bundles check keeps an app without the provider free of it. |
| Symbol subsets | A Node.js tool, `MaterialSymbols` in `src/symbols`, which a site imports from `@noldova/ui.components.angular/symbols` to serve only the symbol glyphs it draws, with `styles/kit-without-symbol-font.css` in place of `styles/kit.css`, as [KIT.md](KIT.md#icons-a-site-subsets) says; no browser loads it. |
| Testing helpers | The fixtures and providers of the kit's own tests, in `src/testing`, which products' tests import from `@noldova/ui.components.angular/testing`. The build keeps every other entry from reaching them or Vitest. |

## Dependencies

```text
products (desktop apps, websites)
        │  install a published version
        ▼
@noldova/ui.components.angular ──────────┐
        │                                │
        ▼                                ▼
@noldova/context.exceptions ──▶ @noldova/context.core
```

- Products depend on a published version of the packages.
- `@noldova/ui.components.angular` takes `@noldova/context.core` and `@noldova/context.exceptions`, the context repository's packages, published on npm, as peer dependencies, so an app holds one copy of each beside the kit.
  Each peer is the range the kit's [README](../src/noldova.ui.components.angular/README.md#what-an-app-needs) sets.
  The kit's own `package.json` and the docs site's install them from npm, `https://registry.npmjs.org`, at that lowest version, exactly.
- No package depends on a product.
- The rules for the public API, its versions, copying and outside material are in [AGENTS.md](../AGENTS.md#the-package).

## Code

The code rules only this repository has; [Noldova's standards](https://github.com/noldova-com/.github/blob/main/standards/AGENTS.md) hold the rest.

- **File names:** Angular's `component` and `directive` are final role words, so `MenuTriggerDirective` lives in `menu-trigger.directive.ts`.
- **Strings:** a class keeps the strings no other class uses in its own `<name>.resources.ts` beside it, one `<Name>Resources` class, which only that class and its specs import: a component, directive or service, and a model or another class too.
  `src/resources.ts` keeps every string that two classes use, or that a spec of another class reads, apart from the shared strings that files of their own keep:
  - the DOM, ARIA and look names the site entry's parts share, in `src/dom-resources.ts`, `DomResources`, so a website's start reaches none of the kit's other shared strings;
  - the strings a part on a lazy page shares with other parts, in a `src/<name>-resources.ts` named for what they are, such as the copy strings in `src/copy-resources.ts`, `CopyResources`, which the code block, the message and the tool call read, and the word-wrap strings in `src/word-wrap-resources.ts`, `WordWrapResources`, which the code block and the diff view read;
  - the strings a family of models shares, in the resources of the model they belong to, such as the code lines' class and line break in `src/app/models/code-lines.resources.ts`, `CodeLinesResources`, which the settled lines, the tokenizer and the rendered text read too.

  So the code block reads none of `src/resources.ts`, and a lazy page that shows it adds none of the kit's other strings to an app's start; the Kit bundles check's `bundle-lazy-code-block` and `bundle-lazy-pages` keep it so.
  A template reaches its part's class through a `partResources` field, the package's `Resources` through `resources`, `DomResources` through `domResources`, and a shared strings file through a field named for it: `copyResources` for `CopyResources`, `wrapResources` for `WordWrapResources` and `lineResources` for `CodeLinesResources`.
  A component's, directive's or service's file drops its kind word, `tab.resources.ts`, unless another class shares the name, in one folder or across the package; then it keeps it, as `plan-component.resources.ts` and `PlanComponentResources` beside the model's `plan.resources.ts`.
  So an app that imports one part ships no other class's strings, and the Kit bundles check's `bundle-button` keeps it so.
- **Exports:** a test that checks what a module leaves out of its exports imports the module as a namespace.
- **Imports:** a relative import in `src/noldova.ui.components.angular/src/` names its file with `.js`, as in `../app/components/button/button.component.js`, so Node.js and TypeScript's NodeNext resolution load the published package without a bundler.
  The Angular compiler writes some imports of its own, such as one for each host directive in another file, as `import * as i1 from "./reveal-delay.directive"`, and the kit's build adds `.js` to them.
  It then fails when a compiled file imports one of the package's own files without its extension, or one the package doesn't hold.
- **Test helpers:** a package's public test helpers live in `src/testing/`, a second source tree beside `src/app/` that uses the same concept categories.
  Only the package's testing entries import it, so an app's bundle never takes the helpers: `src/api/testing.ts` for a test's browser side, and `src/api/testing-node.ts` for what a `vitest.config.mts` runs in Node.js, whose source is in `src/testing/node/`.
  The build refuses any other entry that reaches it or imports `vitest`.
  It compiles those entries on their own, with `tsconfig.testing.json`, which adds the Node.js types Vitest's declarations use, so the other entries' code never sees them.
  As for the symbols entry, the specs' compile and the Angular specs' coverage leave `src/testing/node/` out, and its tests are `node --test` files in `tests/node/`.
- **Node.js code:** the symbols entry, `src/api/symbols.ts`, and its source in `src/symbols/` run only in Node.js.
  The build compiles that entry on its own, with `tsconfig.symbols.json`, which adds the Node.js types; the specs' compile and the Angular specs' coverage leave it out, and its tests are `node --test` files in `tests/node/`.
- **Foundation value checks:** the kit's production code uses context.core's additions to the global `Object` and `String` constructors.
  The value checks are `Object.isUndefined`, `Object.isNull`, `Object.isNullOrUndefined`, `Object.isString`, `Object.isNumber`, `Object.isBigInt`, `Object.isBoolean`, `Object.isObject`, `Object.isFunction`, `String.isNullOrEmpty` and `String.isNullOrWhitespace`, and the empty string is `String.empty`.
  They replace comparisons with `undefined` and `null`, comparisons of a `typeof` result, and `""`.
  A file that uses them imports `@noldova/context.core`, usually as `import "@noldova/context.core";`, and never with `import type`.
  The Core implements them with the language's own operations, and their declarations keep TypeScript's narrowing.
  Each package's `scripts/` use the language's own checks, because they run before the packages are built.
- **Exceptions:** every exception the kit owns extends `UiComponentsException`, in `src/app/exceptions/`, which extends context's `Exception`, so an app catches the kit's failures, and only the kit's, as that one type.
  The kit's exceptions are `CodeHighlightingException`, exported from the `code-highlighting` entry, and `DiffException`, `LinkReferenceException`, `MarkdownException`, `ThemeException`, `TreeMoveException` and `VirtualListException`, exported with the base from the main entry; a new one extends the base too.
- **Comments:** as [Noldova's code standard](https://github.com/noldova-com/.github/blob/main/standards/CODE.md#comments-and-api-documentation) says; the API documentation is in each entry's `src/api/<entry>.d.ts`, and a workflow names the release beside each action pinned to a commit SHA, as the security standard requires.
  The kit's build carries that documentation onto the declarations the Angular compiler writes for each entry, and fails when the two declare different exports or members; the root build compares the installed kit's declarations with them too.
- **License headers:** [Noldova's code standard](https://github.com/noldova-com/.github/blob/main/standards/CODE.md#licenses) says which files hold the license header.
  The docs site's trademark SVGs, `favicon.svg` and `assets/noldova-wordmark.svg`, hold instead a header that says they are Noldova's trademark and not under the MIT License, as the README's [Trademarks](../README.md#trademarks) says.
