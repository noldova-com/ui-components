/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Counts the frames the page renders from its start until it stops, each in the task after that frame's rendering step, as
// RenderedFrameFixture.nextAsync waits for one, so a failure can say how many frames had been rendered with a newly rendered part.
export class FrameCountFixture {
  private count: number = 0;
  private request: number = 0;
  private channel: MessageChannel | null = null;
  private waiting: (() => void)[] = [];

  public get frames(): number {
    return this.count;
  }

  public start(): void {
    this.stop();
    this.count = 0;
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      if (this.channel !== channel)
        return;
      this.count++;
      this.ask(channel);
      const waiting = this.waiting;
      this.waiting = [];
      waiting.forEach(counted => counted());
    };
    this.channel = channel;
    this.ask(channel);
  }

  public stop(): void {
    cancelAnimationFrame(this.request);
    this.channel?.port1.close();
    this.channel = null;
  }

  // Waits on the count's own channel for the next frame it counts, so a reader sees exactly the frames counted so far, with no
  // order assumed between this channel's task and another's.
  public nextAsync(): Promise<number> {
    return new Promise(resolve => this.waiting.push(() => resolve(this.count)));
  }

  private ask(channel: MessageChannel): void {
    this.request = requestAnimationFrame(() => channel.port2.postMessage(null));
  }
}
