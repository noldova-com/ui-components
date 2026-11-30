/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IImageLoads } from "../../src/app/interfaces/i-image-loads";

export class HeldImageLoadsFixture implements IImageLoads {
  public decodes: number = 0;
  private isDone: boolean;
  private finishDecodes: () => void = () => undefined;
  private readonly decoded: Promise<void> = new Promise<void>(resolve => {
    this.finishDecodes = resolve;
  });

  public constructor(isLoaded: boolean) {
    this.isDone = isLoaded;
  }

  public isLoaded(): boolean {
    return this.isDone;
  }

  public decodeAsync(): Promise<void> {
    this.decodes++;
    return this.decoded;
  }

  public finish(): void {
    this.isDone = true;
    this.finishDecodes();
  }
}
