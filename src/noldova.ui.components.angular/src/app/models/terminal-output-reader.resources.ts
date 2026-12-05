/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TerminalOutputStyle } from "../enums/terminal-output-style.js";

/**
 * The control characters, escape sequences and SGR codes that
 * {@link TerminalOutputReader} reads.
 */
export class TerminalOutputReaderResources {
  public static readonly terminalOutputEscape: string = "\u001b";
  public static readonly terminalOutputBell: string = "\u0007";
  public static readonly terminalOutputLineFeed: string = "\n";
  public static readonly terminalOutputCarriageReturn: string = "\r";
  public static readonly terminalOutputTab: string = "\t";
  public static readonly terminalOutputControlSequenceStart: string = "[";
  public static readonly terminalOutputCommandStart: string = "]";
  public static readonly terminalOutputStringTerminator: string = "\\";
  public static readonly terminalOutputSgrFinal: string = "m";
  public static readonly terminalOutputSgrSeparator: string = ";";
  public static readonly terminalOutputSgrSubSeparator: string = ":";
  public static readonly terminalOutputSgrSubParameters: RegExp = /:.*/s;
  public static readonly terminalOutputIntermediateFirst: number = 0x20;
  public static readonly terminalOutputIntermediateLast: number = 0x2f;
  public static readonly terminalOutputFinalFirst: number = 0x40;
  public static readonly terminalOutputFinalLast: number = 0x7e;
  public static readonly terminalOutputControlLast: number = 0x1f;
  public static readonly terminalOutputDelete: number = 0x7f;

  public static readonly terminalOutputReset: number = 0;
  public static readonly terminalOutputForegroundFirst: number = 30;
  public static readonly terminalOutputForegroundLast: number = 37;
  public static readonly terminalOutputForegroundExtended: number = 38;
  public static readonly terminalOutputForegroundDefault: number = 39;
  public static readonly terminalOutputBackgroundFirst: number = 40;
  public static readonly terminalOutputBackgroundLast: number = 47;
  public static readonly terminalOutputBackgroundExtended: number = 48;
  public static readonly terminalOutputBackgroundDefault: number = 49;
  public static readonly terminalOutputBrightForegroundFirst: number = 90;
  public static readonly terminalOutputBrightForegroundLast: number = 97;
  public static readonly terminalOutputBrightBackgroundFirst: number = 100;
  public static readonly terminalOutputBrightBackgroundLast: number = 107;
  public static readonly terminalOutputBrightOffset: number = 8;
  public static readonly terminalOutputIndexedColor: number = 5;
  public static readonly terminalOutputRgbColor: number = 2;
  public static readonly terminalOutputRgbChannels: number = 3;
  public static readonly terminalOutputUnderline: number = 4;
  public static readonly terminalOutputUnderlineOff: number = 24;

  /** The SGR codes that set a style, by code. */
  public static readonly terminalOutputStyleSets: ReadonlyMap<number, number> = new Map([
    [1, TerminalOutputStyle.Bold],
    [2, TerminalOutputStyle.Dim],
    [3, TerminalOutputStyle.Italic],
    [4, TerminalOutputStyle.Underline],
    [7, TerminalOutputStyle.Inverse],
    [8, TerminalOutputStyle.Invisible],
    [9, TerminalOutputStyle.Strikethrough],
    [53, TerminalOutputStyle.Overline]
  ]);

  /** The SGR codes that clear styles, by code. */
  public static readonly terminalOutputStyleClears: ReadonlyMap<number, number> = new Map([
    [22, TerminalOutputStyle.Bold | TerminalOutputStyle.Dim],
    [23, TerminalOutputStyle.Italic],
    [24, TerminalOutputStyle.Underline],
    [27, TerminalOutputStyle.Inverse],
    [28, TerminalOutputStyle.Invisible],
    [29, TerminalOutputStyle.Strikethrough],
    [55, TerminalOutputStyle.Overline]
  ]);
}
