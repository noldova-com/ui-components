/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { exampleFiles as typeScaleFiles } from "@docs-generated/examples/type-scale-example.js";

import { Resources } from "../../../resources.js";
import { DocsTokenGroup } from "../../enums/docs-token-group.js";
import { DocsExample } from "../../models/docs-example.js";
import { DocsThemeTokens } from "../../models/docs-theme-tokens.js";
import type { DocsTokenTable } from "../../models/docs-token-table.js";
import { DocsFitTableDirective } from "../docs-fit-table/docs-fit-table.directive.js";
import { ExampleViewComponent } from "../example-view/example-view.component.js";
import { TypeScaleExampleComponent } from "../type-scale-example/type-scale-example.component.js";
import { TokensPageResources } from "./tokens-page.resources.js";

@Component({
  selector: "nol-docs-tokens-page",
  imports: [DocsFitTableDirective, ExampleViewComponent],
  templateUrl: "./tokens-page.component.html",
  styleUrl: "./tokens-page.component.css"
})
export class TokensPageComponent {
  protected readonly resources: typeof Resources = Resources;
  protected readonly partResources: typeof TokensPageResources = TokensPageResources;
  protected readonly themeName: string = DocsThemeTokens.theme.name;
  protected readonly tables: readonly DocsTokenTable[] = DocsThemeTokens.tables;
  protected readonly groups: typeof DocsTokenGroup = DocsTokenGroup;
  protected readonly typeScaleExample: DocsExample = new DocsExample(TokensPageResources.typeScaleTitle, TypeScaleExampleComponent, typeScaleFiles);
}
