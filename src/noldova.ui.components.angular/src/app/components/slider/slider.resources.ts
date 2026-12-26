/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class SliderResources {
  public static readonly sliderMinimum: number = 0;
  public static readonly sliderMaximum: number = 100;
  // The most decimals toFixed and a number format take.
  public static readonly sliderMostDecimals: number = 100;
  public static readonly sliderMirroredKeys: ReadonlyMap<string, string> = new Map<string, string>([["ArrowRight", "ArrowLeft"], ["ArrowLeft", "ArrowRight"]]);
  public static readonly sliderKeys: ReadonlyMap<string, number> = new Map<string, number>([
    ["ArrowLeft", -1],
    ["ArrowDown", -1],
    ["ArrowRight", 1],
    ["ArrowUp", 1],
    ["PageDown", -10],
    ["PageUp", 10],
    ["Home", Number.NEGATIVE_INFINITY],
    ["End", Number.POSITIVE_INFINITY]
  ]);
}
