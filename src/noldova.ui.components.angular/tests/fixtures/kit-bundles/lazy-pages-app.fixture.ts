/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { bootstrapApplication } from "@angular/platform-browser";
import { Typography, TypographyPainter } from "@noldova/ui.components.angular/typography";

import { StartAppComponent } from "./start-app.component";

// The lazy code block app's start and pages without the code block page, so the check can tell what that page adds to the start.
TypographyPainter.paint(document.documentElement, new Typography());
void bootstrapApplication(StartAppComponent).then(async t => {
  const pages = await Promise.all([import("./notes-page.component"), import("./help-page.component")]);
  t.bootstrap(pages[0].NotesPageComponent);
  t.bootstrap(pages[1].HelpPageComponent);
});
