/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TerminalOutputStyle } from "../../../src/app/enums/terminal-output-style";
import type { TerminalOutputLine } from "../../../src/app/models/terminal-output-line";
import { TerminalOutputReader } from "../../../src/app/models/terminal-output-reader";
import { TerminalOutputRun } from "../../../src/app/models/terminal-output-run";

const ESC = "\u001b";

const shapeOf = (lines: readonly TerminalOutputLine[]): unknown[] =>
  lines.map(t => [t.text, t.runs.map(r => [r.length, r.foreground, r.background, r.style])]);

describe("TerminalOutputReader", () => {
  it("reads plain text into lines with no runs", () => {
    expect(shapeOf(TerminalOutputReader.read("bin\nboot\n"))).toEqual([["bin", []], ["boot", []], ["", []]]);
  });

  it("reads the 16 colors, their bright forms and the defaults, for the foreground and the background", () => {
    const lines = TerminalOutputReader.read(`${ESC}[31ma${ESC}[92mb${ESC}[39mc${ESC}[44md${ESC}[103me${ESC}[49mf`);

    expect(shapeOf(lines)).toEqual([["abcdef", [[1, 1, -1, 0], [1, 10, -1, 0], [1, -1, -1, 0], [1, -1, 4, 0], [1, -1, 11, 0]]]]);
  });

  it("reads 256-color and RGB colors, with semicolons or colons", () => {
    const lines = TerminalOutputReader.read(`${ESC}[38;5;208ma${ESC}[48;2;1;2;3mb${ESC}[0;38:5:42mc${ESC}[38;5;300md`);

    expect(shapeOf(lines)).toEqual([["abcd", [[1, 208, -1, 0], [1, 208, TerminalOutputRun.rgb(1, 2, 3), 0], [2, 42, -1, 0]]]]);
  });

  it("reads an empty parameter as 0, and skips an extended color of an unknown kind or with a channel past 255, keeping the codes after it", () => {
    const lines = TerminalOutputReader.read(`${ESC}[31;;32ma${ESC}[0;38;7;1mb${ESC}[0;38;2;300;0;0;4mc`);

    expect(shapeOf(lines)).toEqual([["abc", [[1, 2, -1, 0], [1, -1, -1, TerminalOutputStyle.Bold], [1, -1, -1, TerminalOutputStyle.Underline]]]]);
  });

  it("sets and clears each style, and resets all with 0 or an empty SGR", () => {
    const bold = TerminalOutputStyle.Bold;
    const lines = TerminalOutputReader.read(
      `${ESC}[1;2;3;4ma${ESC}[22mb${ESC}[7;8;9;53mc${ESC}[23;24;27;28;29;55md${ESC}[1me${ESC}[mf${ESC}[1mg${ESC}[0mh`);
    const all = TerminalOutputStyle.Italic | TerminalOutputStyle.Underline;

    expect(shapeOf(lines)).toEqual([["abcdefgh", [
      [1, -1, -1, bold | TerminalOutputStyle.Dim | all],
      [1, -1, -1, all],
      [1, -1, -1, all | TerminalOutputStyle.Inverse | TerminalOutputStyle.Invisible | TerminalOutputStyle.Strikethrough | TerminalOutputStyle.Overline],
      [1, -1, -1, 0],
      [1, -1, -1, bold],
      [1, -1, -1, 0],
      [1, -1, -1, bold]
    ]]]);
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

    expect(shapeOf(lines)).toEqual([["ok", [[2, 2, -1, 0]]], ["next", [[4, 2, -1, 0]]]]);
    expect(shapeOf(reader.append("[0mx"))).toEqual([["ok", [[2, 2, -1, 0]]], ["nextx", [[4, 2, -1, 0]]]]);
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
