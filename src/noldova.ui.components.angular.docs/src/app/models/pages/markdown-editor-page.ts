/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/markdown-document.js";
import { exampleFiles as markdownEditorFiles } from "@docs-generated/examples/markdown-editor-example.js";

import {
  GalleryMarkdownDocumentComponent
} from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-markdown-document.component.js";
import { MarkdownEditorExampleComponent } from "../../components/markdown-editor-example/markdown-editor-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { MarkdownEditorPageResources } from "./markdown-editor-page.resources.js";

export class MarkdownEditorPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(MarkdownEditorPageResources.title, MarkdownEditorPageResources.componentName, [
    new DocsExample(MarkdownEditorPageResources.markdownEditorTitle, MarkdownEditorExampleComponent, markdownEditorFiles)
  ], GalleryMarkdownDocumentComponent, kitDocument, MarkdownEditorPageResources.keys, MarkdownEditorPageResources.roles);
}
