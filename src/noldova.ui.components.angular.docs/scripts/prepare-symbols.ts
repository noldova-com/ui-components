/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from "node:path";

import Config from "../../noldova.ui.components.angular/scripts/config.ts";
import Script from "../../noldova.ui.components.angular/scripts/script.ts";
import { DocsSymbols } from "./docs/docs-symbols.ts";

// npm run symbols refreshes the docs site's subset of the symbol font; npm run symbols:check checks it.
export class PrepareSymbols extends Script {
  public override async runAsync(): Promise<void> {
    await (await DocsSymbols.createAsync(path.resolve(Config.ROOT))).runAsync(process.argv.slice(2));
  }
}

const preparer = new PrepareSymbols();
await preparer.runAsEntryPointAsync();
