/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { GallerySize } from "../../enums/gallery-size.js";
import { MarkdownDocumentView } from "../../enums/markdown-document-view.js";
import { MarkdownCompareComponent } from "../markdown-compare/markdown-compare.component.js";
import { MarkdownDocumentComponent } from "../markdown-document/markdown-document.component.js";
import { MarkdownEditorComponent } from "../markdown-editor/markdown-editor.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";
import { GalleryStateDirective } from "./gallery-state.directive.js";

@Component({
  selector: "nol-gallery-markdown-document",
  imports: [GalleryCellComponent, GallerySpecimenComponent, GalleryStateDirective, MarkdownCompareComponent, MarkdownDocumentComponent,
    MarkdownEditorComponent],
  templateUrl: "./gallery-markdown-document.component.html",
  styleUrl: "./gallery-content.component.css"
})
export class GalleryMarkdownDocumentComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
  protected readonly sizes: typeof GallerySize = GallerySize;
  protected readonly views: typeof MarkdownDocumentView = MarkdownDocumentView;
}
