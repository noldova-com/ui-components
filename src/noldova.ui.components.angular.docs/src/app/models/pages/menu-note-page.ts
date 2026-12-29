/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/menu.js";
import { exampleFiles as menuNoteAloneFiles } from "@docs-generated/examples/menu-note-alone-example.js";
import { exampleFiles as menuNoteRowsFiles } from "@docs-generated/examples/menu-note-rows-example.js";

import { GalleryMenuComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-menu.component.js";
import { MenuNoteAloneExampleComponent } from "../../components/menu-note-alone-example/menu-note-alone-example.component.js";
import { MenuNoteRowsExampleComponent } from "../../components/menu-note-rows-example/menu-note-rows-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { MenuNotePageResources } from "./menu-note-page.resources.js";

export class MenuNotePage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(MenuNotePageResources.title, MenuNotePageResources.componentName, [
    new DocsExample(MenuNotePageResources.menuNoteRowsTitle, MenuNoteRowsExampleComponent, menuNoteRowsFiles),
    new DocsExample(MenuNotePageResources.menuNoteAloneTitle, MenuNoteAloneExampleComponent, menuNoteAloneFiles)
  ], GalleryMenuComponent, kitDocument, MenuNotePageResources.keys, MenuNotePageResources.roles);
}
