/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class RenderedFrameFixture {
  // Resolves in the animation callbacks of the frame the count names, before that frame renders, where a source's late answer or a host's change comes.
  public static async animationFramesAsync(count: number): Promise<void> {
    for (let frame = 0; frame < count; frame++)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  }

  public static async nextAsync(): Promise<void> {
    await this.animationFramesAsync(1);
    await this.paintedAsync();
  }

  // Asked for within a frame's animation callbacks, resolves once that frame is painted.
  public static async paintedAsync(): Promise<void> {
    await new Promise<void>(resolve => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        resolve();
      };
      channel.port2.postMessage(null);
    });
  }
}
