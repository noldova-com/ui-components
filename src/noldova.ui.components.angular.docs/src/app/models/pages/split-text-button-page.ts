/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/split-text-button.js";
import { exampleFiles as splitTextButtonFiles } from "@docs-generated/examples/split-text-button-example.js";

import { GallerySplitTextButtonComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-split-text-button.component.js";
import { SplitTextButtonExampleComponent } from "../../components/split-text-button-example/split-text-button-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SplitTextButtonPageResources } from "./split-text-button-page.resources.js";

export class SplitTextButtonPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SplitTextButtonPageResources.title, SplitTextButtonPageResources.componentName, [
    new DocsExample(SplitTextButtonPageResources.splitTextButtonTitle, SplitTextButtonExampleComponent, splitTextButtonFiles)
  ], GallerySplitTextButtonComponent, kitDocument, SplitTextButtonPageResources.keys, SplitTextButtonPageResources.roles);
}
