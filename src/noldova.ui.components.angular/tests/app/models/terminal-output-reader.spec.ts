/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TerminalOutputStyle } from "../../../src/app/enums/terminal-output-style";
import { TerminalOutputLine } from "../../../src/app/models/terminal-output-line";
import { TerminalOutputReader } from "../../../src/app/models/terminal-output-reader";
import { TerminalOutputRun } from "../../../src/app/models/terminal-output-run";

describe("TerminalOutputReader", () => {
  const ESC = "\u001b";
  const plain = TerminalOutputRun.defaultColor;
  const bold = TerminalOutputStyle.Bold;
  const underline = TerminalOutputStyle.Underline;
  const lineOf = (text: string, ...runs: TerminalOutputRun[]): TerminalOutputLine => new TerminalOutputLine(text, false, runs);
  const runOf = (length: number, foreground: number, background: number = plain, style: number = 0): TerminalOutputRun =>
    new TerminalOutputRun(length, foreground, background, style);

  it("reads plain text into lines with no runs", () => {
    expect(TerminalOutputReader.read("bin\nboot\n")).toEqual([lineOf("bin"), lineOf("boot"), lineOf("")]);
  });

  it("reads the 16 colors, their bright forms and the defaults, for the foreground and the background", () => {
    const lines = TerminalOutputReader.read(`${ESC}[31ma${ESC}[92mb${ESC}[39mc${ESC}[44md${ESC}[103me${ESC}[49mf`);

    expect(lines).toEqual([lineOf("abcdef", runOf(1, 1), runOf(1, 10), runOf(1, plain), runOf(1, plain, 4), runOf(1, plain, 11))]);
  });

  it("reads 256-color and RGB colors, with semicolons or colons", () => {
    const lines = TerminalOutputReader.read(`${ESC}[38;5;208ma${ESC}[48;2;1;2;3mb${ESC}[0;38:5:42mc${ESC}[38;5;300md`);

    expect(lines).toEqual([lineOf("abcd", runOf(1, 208), runOf(1, 208, TerminalOutputRun.rgb(1, 2, 3)), runOf(2, 42))]);
  });

  it("reads a colon RGB color with or without its color space, and the underline's style, as one code each", () => {
    const lines = TerminalOutputReader.read(`${ESC}[38:2::255:0:0ma${ESC}[48:2:0:0:255;4:3mb${ESC}[4:0;38:2:9:9mc`);

    expect(lines).toEqual([lineOf("abc", runOf(1, TerminalOutputRun.rgb(255, 0, 0)), runOf(1, TerminalOutputRun.rgb(255, 0, 0), TerminalOutputRun.rgb(0, 0, 255), underline),
      runOf(1, TerminalOutputRun.rgb(255, 0, 0), TerminalOutputRun.rgb(0, 0, 255)))]);
  });

  it("reads an empty parameter as 0, and skips an extended color of an unknown kind or with a channel past 255, keeping the codes after it", () => {
    const lines = TerminalOutputReader.read(`${ESC}[31;;32ma${ESC}[0;38;7;1mb${ESC}[0;38;2;300;0;0;4mc`);

    expect(lines).toEqual([lineOf("abc", runOf(1, 2), runOf(1, plain, plain, bold), runOf(1, plain, plain, underline))]);
  });

  it("sets and clears each style, and resets all with 0 or an empty SGR", () => {
    const all = TerminalOutputStyle.Italic | underline;
    const lines = TerminalOutputReader.read(
      `${ESC}[1;2;3;4ma${ESC}[22mb${ESC}[7;8;9;53mc${ESC}[23;24;27;28;29;55md${ESC}[1me${ESC}[mf${ESC}[1mg${ESC}[0mh`);
    const shown = all | TerminalOutputStyle.Inverse | TerminalOutputStyle.Invisible | TerminalOutputStyle.Strikethrough | TerminalOutputStyle.Overline;

    expect(lines).toEqual([lineOf("abcdefgh", runOf(1, plain, plain, bold | TerminalOutputStyle.Dim | all), runOf(1, plain, plain, all), runOf(1, plain, plain, shown),
      runOf(1, plain), runOf(1, plain, plain, bold), runOf(1, plain), runOf(1, plain, plain, bold))]);
  });

  it("drops other escape sequences and control characters but keeps a tab", () => {
    const text = `a${ESC}[2Kb${ESC}]0;title\u0007c${ESC}]8;;https://example.com${ESC}\\d${ESC}(Be\u0007\b\u007ff\tg`;

    expect(TerminalOutputReader.read(text).map(t => t.text)).toEqual(["abcdef\tg"]);
  });

  it("starts a line over at a carriage return a line feed doesn't follow, and ends it at a CRLF", () => {
    expect(TerminalOutputReader.read("10%\r50%\r100%\r\ndone\r").map(t => t.text)).toEqual(["100%", "done"]);
  });

  it("carries a color and an escape split across chunks, and a carriage return at a chunk's end", () => {
    const reader = new TerminalOutputReader();
    reader.append(`${ESC}[3`);
    reader.append(`2mo`);
    reader.append(`k\r`);
    const lines = reader.append(`\nnext${ESC}`);

    expect(lines).toEqual([lineOf("ok", runOf(2, 2)), lineOf("next", runOf(4, 2))]);
    expect(reader.append("[0mx")).toEqual([lineOf("ok", runOf(2, 2)), lineOf("nextx", runOf(4, 2))]);
  });

  it("carries an operating system command and a character set escape split across chunks, showing none of either", () => {
    const reader = new TerminalOutputReader();
    reader.append(`a${ESC}]0;ti`);
    reader.append(`tle\u0007b${ESC}(`);

    expect(reader.append("Bc").map(t => t.text)).toEqual(["abc"]);
  });

  it("gives a new array at each append, keeping the ended lines' objects", () => {
    const reader = new TerminalOutputReader();
    const first = reader.append("a\nb");
    const second = reader.append("c");

    expect(second).not.toBe(first);
    expect(second[0]).toBe(first[0]);
    expect(second[1]?.text).toBe("bc");
    expect(reader.lines).toBe(second);
  });

  it("gives its text without escapes, its lines joined by line feeds", () => {
    const reader = new TerminalOutputReader();

    expect(reader.text).toBe("");
    reader.append(`${ESC}[1mok${ESC}[0m\r\nfail\n`);
    expect(reader.text).toBe("ok\nfail\n");
  });
});
