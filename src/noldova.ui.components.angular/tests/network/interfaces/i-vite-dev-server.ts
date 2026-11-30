/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export interface IViteDevServer {
  // The server's Node HTTP server, null in middleware mode, where Vite has none.
  readonly httpServer: object | null;
}
