/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Server } from "node:http";

import type { IViteDevServer } from "./interfaces/i-vite-dev-server.ts";

// The Vite plugin that keeps the test servers' idle connections open past any gap between a run's requests, so the browser keeps the few it opens
// at a page's start for the whole run. With Node's default, 5 s, the server closed most of them between spec files, and the browser opened new ones:
// on Windows each new connection takes a random local port, which at times fails with net::ERR_NO_BUFFER_SPACE, and each spec file importing the
// module it was for then failed to import. Chromium closes a connection it has used after 5 minutes idle, so the server never closes one first.
export class KeptConnections {
  public static readonly KEEP_ALIVE: number = 600_000;

  private static readonly NAME: string = "noldova-kept-connections";

  public readonly name: string = KeptConnections.NAME;
  public readonly configureServer: (server: IViteDevServer) => void = server => {
    if (server.httpServer instanceof Server)
      server.httpServer.keepAliveTimeout = KeptConnections.KEEP_ALIVE;
  };
}
