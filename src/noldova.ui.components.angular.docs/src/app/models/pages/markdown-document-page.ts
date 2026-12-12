/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/markdown-document.js";
import { exampleFiles as markdownDocumentFiles } from "@docs-generated/examples/markdown-document-example.js";

import {
  GalleryMarkdownDocumentComponent
} from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-markdown-document.component.js";
import { MarkdownDocumentExampleComponent } from "../../components/markdown-document-example/markdown-document-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { MarkdownDocumentPageResources } from "./markdown-document-page.resources.js";

export class MarkdownDocumentPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(MarkdownDocumentPageResources.title, MarkdownDocumentPageResources.componentName, [
    new DocsExample(MarkdownDocumentPageResources.markdownDocumentTitle, MarkdownDocumentExampleComponent, markdownDocumentFiles)
  ], GalleryMarkdownDocumentComponent, kitDocument, MarkdownDocumentPageResources.keys, MarkdownDocumentPageResources.roles);
}
