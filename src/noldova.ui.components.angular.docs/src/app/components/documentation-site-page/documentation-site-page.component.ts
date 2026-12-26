/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { CodeBlockComponent } from "@noldova/ui.components.angular";
import { MarkdownViewComponent } from "@noldova/ui.components.angular/markdown";

import { kitDocument } from "@docs-generated/documents/site-docs.js";
import { exampleFiles } from "@docs-generated/examples/site-docs-site-example.js";

import { Resources } from "../../../resources.js";
import type { IApiComponent } from "../../interfaces/i-api-component.js";
import type { IExampleFile } from "../../interfaces/i-example-file.js";
import { ApiReference } from "../../models/api-reference.js";
import { DocsSpecification } from "../../models/docs-specification.js";
import { ApiTableComponent } from "../api-table/api-table.component.js";
import { DocsFitTableDirective } from "../docs-fit-table/docs-fit-table.directive.js";
import { DocsLinksDirective } from "../docs-links/docs-links.directive.js";
import { DocumentationSitePageResources } from "./documentation-site-page.resources.js";

@Component({
  selector: "nol-docs-documentation-site-page",
  imports: [ApiTableComponent, CodeBlockComponent, DocsFitTableDirective, DocsLinksDirective, MarkdownViewComponent],
  templateUrl: "./documentation-site-page.component.html"
})
export class DocumentationSitePageComponent {
  protected readonly resources: typeof Resources = Resources;
  protected readonly partResources: typeof DocumentationSitePageResources = DocumentationSitePageResources;
  protected readonly components: readonly IApiComponent[] = DocumentationSitePageResources.componentNames.map(t => ApiReference.find(t));
  protected readonly files: readonly IExampleFile[] = exampleFiles;
  protected readonly specification: string = DocsSpecification.withParagraphs(kitDocument);
}
