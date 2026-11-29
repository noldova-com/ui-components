/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

// The Node.js tests and the docs site's scripts run the kit's source, whose relative imports name the .js file its build writes; this resolves each to the
// .ts source beside the importing file, where that exists, as the build's own module resolution does.
const builtExtension = /\.js$/u;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && builtExtension.test(specifier) && !Object.isUndefined(context.parentURL)) {
      const source = new URL(specifier.replace(builtExtension, ".ts"), context.parentURL);
      if (existsSync(fileURLToPath(source)))
        return nextResolve(source.href, context);
    }
    return nextResolve(specifier, context);
  }
});
