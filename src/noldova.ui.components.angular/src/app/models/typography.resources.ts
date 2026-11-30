/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class TypographyResources {
  public static readonly panelSizeParameter: string = "panelSize";
  public static readonly messageSizeParameter: string = "messageSize";
  public static readonly codeSizeParameter: string = "codeSize";
  public static readonly defaultRootSize: number = 16;
  public static readonly defaultPanelSize: number = 13;
  public static readonly defaultMessageSize: number = 13;
  public static readonly defaultCodeSize: number = 12;
  public static readonly minimumTextSize: number = 12;
  public static readonly maximumTextSize: number = 18;

  public static formatTextSizeOutOfRange(parameterName: string, size: number): string {
    return `The ${parameterName} must be from ${TypographyResources.minimumTextSize} to ${TypographyResources.maximumTextSize} CSS pixels; ${size} is outside that range.`;
  }
}
