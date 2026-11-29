/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import * as codeBlock from "@noldova/ui.components.angular/code-block";
import * as siteCodeBlock from "@noldova/ui.components.angular/site/code-block";

import { SiteCodeBlockComponent } from "../../src/app/components/code-block/site-code-block.component";

describe("the kit's site code block entry", () => {
  it("publishes the site code block with the run models it binds and the clipboard writer, the same classes as the code-block entry's", () => {
    expect({ ...siteCodeBlock }).toEqual({
      ClipboardWriter: codeBlock.ClipboardWriter,
      ShellRun: codeBlock.ShellRun,
      ShellRunState: codeBlock.ShellRunState,
      SiteCodeBlockComponent
    });
  });
});
