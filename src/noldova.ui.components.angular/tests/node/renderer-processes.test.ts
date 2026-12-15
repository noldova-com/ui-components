/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { INetworkRequestEvent } from "../../scripts/angular/interfaces/i-network-request-event.ts";
import type { IPageDebugger } from "../../scripts/angular/interfaces/i-page-debugger.ts";
import { RendererProcesses } from "../../scripts/angular/renderer-processes.ts";

// A page that sends requests with the given ids once its network events are on, which the given error refuses.
class RequestingPage implements IPageDebugger {
  public readonly sent: string[] = [];
  private readonly requestIds: readonly string[];
  private readonly refusal: Error | null;
  private listener: (event: INetworkRequestEvent) => void = () => undefined;

  public constructor(requestIds: readonly string[], refusal: Error | null = null) {
    this.requestIds = requestIds;
    this.refusal = refusal;
  }

  public async send(method: string): Promise<unknown> {
    this.sent.push(method);
    if (!Object.isNull(this.refusal))
      throw this.refusal;
    this.requestIds.forEach(t => this.listener({ requestId: t }));
    return {};
  }

  public on(event: string, listener: (event: never) => void): unknown {
    this.sent.push(event);
    this.listener = listener as (event: INetworkRequestEvent) => void;
    return this;
  }

  public once(): unknown {
    return this;
  }

  public async detach(): Promise<void> {
    this.sent.push("detach");
  }
}

describe("RendererProcesses", () => {
  it("reads a session's renderer from its page's first request that names one, once, and detaches its page", async () => {
    const page = new RequestingPage(["8F0C22", "2844.11", "2845.1"]);
    const processes = new RendererProcesses();
    await processes.watchAsync("session", async () => page);
    await processes.watchAsync("session", async () => await Promise.reject(new Error("opened twice")));

    assert.deepEqual([processes.processOf("session"), page.sent], [2844, ["Network.requestWillBeSent", "Network.enable", "detach"]]);
  });

  it("holds a session until its page's network events are on, or for its limit when they don't turn on, and one it doesn't watch not at all", async () => {
    let open: (page: IPageDebugger) => void = () => undefined;
    const opening = new Promise<IPageDebugger>(resolve => {
      open = resolve;
    });
    const page = new RequestingPage([]);
    const processes = new RendererProcesses(50);
    const limited = new RendererProcesses(50, 50);
    const watched = processes.watchAsync("session", async () => await opening);
    void limited.watchAsync("session", async () => await new Promise<never>(() => undefined));
    let isHeld = true;
    const started = processes.startedAsync("session").then(() => {
      isHeld = false;
    });
    await new Promise(resolve => setImmediate(resolve));
    const before = isHeld;
    open(page);
    await started;
    const sent = [...page.sent];
    await Promise.all([watched, limited.startedAsync("session"), processes.startedAsync("other")]);

    assert.deepEqual([before, sent], [true, ["Network.requestWillBeSent", "Network.enable"]]);
  });

  it("leaves a session without a renderer, its page detached, when no request names one within the limit or its network events don't turn on", async () => {
    const quiet = new RequestingPage(["8F0C22"]);
    const refused = new RequestingPage(["2844.11"], new Error("Target closed"));
    const processes = new RendererProcesses(50);
    await processes.watchAsync("quiet", async () => quiet);
    await processes.watchAsync("refused", async () => refused);

    const sent = ["Network.requestWillBeSent", "Network.enable", "detach"];
    assert.deepEqual([processes.processOf("quiet"), quiet.sent, processes.processOf("refused"), refused.sent], [undefined, sent, undefined, sent]);
  });

  it("leaves a session whose page can't be opened without a renderer", async () => {
    const processes = new RendererProcesses();
    await processes.watchAsync("session", async () => await Promise.reject(new Error("Page \"session\" was not created")));

    assert.equal(processes.processOf("session"), undefined);
  });
});
