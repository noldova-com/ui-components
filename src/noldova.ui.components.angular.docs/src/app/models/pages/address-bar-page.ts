/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/address-bar.js";
import { exampleFiles as addressBarFoldersFiles } from "@docs-generated/examples/address-bar-folders-example.js";

import { GalleryAddressBarComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-address-bar.component.js";
import { AddressBarFoldersExampleComponent } from "../../components/address-bar-folders-example/address-bar-folders-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { AddressBarPageResources } from "./address-bar-page.resources.js";

export class AddressBarPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(AddressBarPageResources.title, AddressBarPageResources.componentName, [
    new DocsExample(AddressBarPageResources.addressBarFoldersTitle, AddressBarFoldersExampleComponent, addressBarFoldersFiles)
  ], GalleryAddressBarComponent, kitDocument, AddressBarPageResources.keys, AddressBarPageResources.roles);
}
