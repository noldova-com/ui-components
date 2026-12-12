/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/markdown-document.js";
import { exampleFiles as markdownCompareFiles } from "@docs-generated/examples/markdown-compare-example.js";

import {
  GalleryMarkdownDocumentComponent
} from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-markdown-document.component.js";
import { MarkdownCompareExampleComponent } from "../../components/markdown-compare-example/markdown-compare-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { MarkdownComparePageResources } from "./markdown-compare-page.resources.js";

export class MarkdownComparePage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(MarkdownComparePageResources.title, MarkdownComparePageResources.componentName, [
    new DocsExample(MarkdownComparePageResources.markdownCompareTitle, MarkdownCompareExampleComponent, markdownCompareFiles)
  ], GalleryMarkdownDocumentComponent, kitDocument, MarkdownComparePageResources.keys, MarkdownComparePageResources.roles);
}
