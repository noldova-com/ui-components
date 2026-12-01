/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { GallerySize } from "../../enums/gallery-size.js";
import { AddressSegment } from "../../models/address-segment.js";
import { AddressBarComponent } from "../address-bar/address-bar.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";
import { GalleryStateDirective } from "./gallery-state.directive.js";

@Component({
  selector: "nol-gallery-address-bar",
  imports: [AddressBarComponent, GalleryCellComponent, GallerySpecimenComponent, GalleryStateDirective],
  templateUrl: "./gallery-address-bar.component.html",
  styleUrl: "./gallery-forms.component.css"
})
export class GalleryAddressBarComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
  protected readonly sizes: typeof GallerySize = GallerySize;
  protected readonly hoveredSegment: string = GalleryResources.hoveredAddressSegment;
  protected readonly focusedSegment: string = GalleryResources.focusedAddressSegment;
  protected readonly segments: readonly AddressSegment[] = GalleryResources.text.addressSegments.map(t => new AddressSegment(t.label, t.path, t.icon));
  protected readonly longSegments: readonly AddressSegment[] = [...this.segments.slice(0, 1),
    new AddressSegment(GalleryResources.text.addressLongName, GalleryResources.text.addressLongPath)];
  protected readonly path: string = GalleryResources.text.addressSegments.at(-1)?.path ?? GalleryResources.text.addressLongPath;
  protected readonly childrenOf = (): Promise<readonly AddressSegment[]> => Promise.resolve([]);
}
