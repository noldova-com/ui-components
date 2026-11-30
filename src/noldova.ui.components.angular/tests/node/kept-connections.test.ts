/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { Agent, type Server, createServer, get } from "node:http";
import { describe, it } from "node:test";

import type { IViteDevServer } from "../network/interfaces/i-vite-dev-server.ts";
import { KeptConnections } from "../network/kept-connections.ts";

class TestDevServer implements IViteDevServer {
  public readonly httpServer: object | null;

  public constructor(httpServer: object | null) {
    this.httpServer = httpServer;
  }
}

// The Keep-Alive header a server answers a keep-alive request with, which names how long it keeps the idle connection, in seconds.
const keepAliveHeaderOfAsync = async (server: Server): Promise<string | undefined> => {
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const agent = new Agent({ keepAlive: true });
  try {
    const address = server.address();
    if (Object.isNull(address) || Object.isString(address))
      throw new Error("The server has no TCP port.");
    return await new Promise<string | undefined>((resolve, reject) => {
      get({ host: "127.0.0.1", port: address.port, agent }, response => {
        response.resume();
        response.once("end", () => resolve(response.headersDistinct["keep-alive"]?.join(", ")));
      }).once("error", reject);
    });
  } finally {
    agent.destroy();
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
};

const answering = (): Server => createServer((_request, response) => response.end("ok"));

describe("KeptConnections", () => {
  it("keeps the test server's idle connections for 10 minutes, as it tells the browser, where Node's default is 5 seconds", async () => {
    const plain = await keepAliveHeaderOfAsync(answering());
    const kept = answering();
    new KeptConnections().configureServer(new TestDevServer(kept));

    assert.deepEqual([plain, kept.keepAliveTimeout, await keepAliveHeaderOfAsync(kept)], ["timeout=5", 600_000, "timeout=600"]);
  });

  it("leaves a server alone that has no HTTP server, as Vite's middleware mode has none", () => {
    assert.doesNotThrow(() => new KeptConnections().configureServer(new TestDevServer(null)));
  });
});
