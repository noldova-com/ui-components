/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/menu.js";
import { exampleFiles as menuItemRowActionsFiles } from "@docs-generated/examples/menu-item-row-actions-example.js";

import { GalleryMenuComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-menu.component.js";
import { MenuItemRowActionsExampleComponent } from "../../components/menu-item-row-actions-example/menu-item-row-actions-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { MenuItemRowPageResources } from "./menu-item-row-page.resources.js";

export class MenuItemRowPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(MenuItemRowPageResources.title, MenuItemRowPageResources.componentName, [
    new DocsExample(MenuItemRowPageResources.menuItemRowActionsTitle, MenuItemRowActionsExampleComponent, menuItemRowActionsFiles)
  ], GalleryMenuComponent, kitDocument, MenuItemRowPageResources.keys, MenuItemRowPageResources.roles);
}
