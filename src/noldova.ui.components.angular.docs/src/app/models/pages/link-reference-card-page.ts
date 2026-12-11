/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/link-reference.js";
import { exampleFiles as linkReferenceCardMessageFiles } from "@docs-generated/examples/link-reference-card-message-example.js";

import { GalleryLinkReferenceChipComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-link-reference-chip.component.js";
import { LinkReferenceCardMessageExampleComponent } from "../../components/link-reference-card-message-example/link-reference-card-message-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { LinkReferenceCardPageResources } from "./link-reference-card-page.resources.js";

export class LinkReferenceCardPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(LinkReferenceCardPageResources.title, LinkReferenceCardPageResources.componentName, [
    new DocsExample(LinkReferenceCardPageResources.linkReferenceCardMessageTitle, LinkReferenceCardMessageExampleComponent, linkReferenceCardMessageFiles)
  ], GalleryLinkReferenceChipComponent, kitDocument, LinkReferenceCardPageResources.keys, LinkReferenceCardPageResources.roles);
}
