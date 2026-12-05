/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Resources } from "../../resources.js";
import { TerminalOutputColorRead } from "./terminal-output-color-read.js";
import { TerminalOutputLine } from "./terminal-output-line.js";
import { TerminalOutputReaderResources as Codes } from "./terminal-output-reader.resources.js";
import { TerminalOutputRun } from "./terminal-output-run.js";

/**
 * Reads text a program printed, with its ANSI SGR escapes, into the
 * {@link TerminalOutputLine}s that `nol-terminal-output` shows, a chunk at a
 * time, as the text grows.
 *
 * The SGR escapes set the runs' colors and styles: the 16 colors, the
 * 256-color palette, RGB, bold, dim, italic, underline, inverse, invisible,
 * strikethrough and overline. A color's or the underline's `:` sub-parameters,
 * as in `38:2:0:255:0:0` or `4:3`, belong to their code. Other escape sequences and control characters
 * are dropped from the text, a tab stays, a line feed starts a new line and a
 * carriage return that a line feed doesn't follow starts its line over. A
 * color, a style or an escape that a chunk ends inside carries into the next
 * chunk, so an append never reads the text before it again.
 *
 * @example
 * ```ts
 * import { TerminalOutputReader } from "@noldova/ui.components.angular";
 *
 * const reader = new TerminalOutputReader();
 * reader.append("\u001b[32mok\u001b[");
 * const lines = reader.append("0m\ndone\n");
 * // lines[0].text is "ok", green; reader.text is "ok\ndone\n".
 * ```
 */
export class TerminalOutputReader {
  private readonly ended: TerminalOutputLine[] = [];
  private line: string = String.empty;
  private runs: TerminalOutputRun[] = [];
  private foreground: number = TerminalOutputRun.defaultColor;
  private background: number = TerminalOutputRun.defaultColor;
  private style: number = 0;
  private pending: string = String.empty;
  private shown: readonly TerminalOutputLine[] = [new TerminalOutputLine(String.empty)];

  /**
   * The lines read so far, the last one the line still being printed. Each
   * {@link append} gives a new array, in which the lines before the last
   * are the same objects as before.
   */
  public get lines(): readonly TerminalOutputLine[] {
    return this.shown;
  }

  /** The text read so far, without its escapes, its lines joined by line feeds. */
  public get text(): string {
    return this.shown.map(t => t.text).join(Codes.terminalOutputLineFeed);
  }

  /**
   * Reads the given text at once.
   *
   * @param text The text, with its escapes.
   * @returns The text's lines.
   */
  public static read(text: string): readonly TerminalOutputLine[] {
    return new TerminalOutputReader().append(text);
  }

  /**
   * Reads the next chunk of the text.
   *
   * @param chunk The text printed after the chunks before it.
   * @returns The lines read so far, as {@link lines} then gives them.
   */
  public append(chunk: string): readonly TerminalOutputLine[] {
    const text = this.pending + chunk;
    this.pending = String.empty;
    let index = 0;
    while (index < text.length) {
      const next = this.readAt(text, index);
      if (Object.isNull(next)) {
        this.pending = text.slice(index);
        break;
      }
      index = next;
    }
    this.shown = Object.freeze([...this.ended, this.lineOf()]);
    return this.shown;
  }

  private readAt(text: string, index: number): number | null {
    const character = text[index];
    if (character === Codes.terminalOutputEscape)
      return this.readEscape(text, index);
    if (character === Codes.terminalOutputCarriageReturn) {
      if (index + 1 >= text.length)
        return null;
      if (text[index + 1] !== Codes.terminalOutputLineFeed) {
        this.line = String.empty;
        this.runs = [];
      }
      return index + 1;
    }
    if (character === Codes.terminalOutputLineFeed) {
      this.ended.push(this.lineOf());
      this.line = String.empty;
      this.runs = [];
      return index + 1;
    }
    let end = index;
    while (end < text.length && TerminalOutputReader.isShown(text.charCodeAt(end), text[end]))
      end++;
    if (end > index)
      this.add(text.slice(index, end));
    return Math.max(end, index + 1);
  }

  private readEscape(text: string, index: number): number | null {
    if (index + 1 >= text.length)
      return null;
    const kind = text[index + 1];
    if (kind === Codes.terminalOutputControlSequenceStart) {
      let end = index + 2;
      while (end < text.length && !TerminalOutputReader.isFinal(text.charCodeAt(end)))
        end++;
      if (end >= text.length)
        return null;
      if (text[end] === Codes.terminalOutputSgrFinal)
        this.apply(text.slice(index + 2, end));
      return end + 1;
    }
    if (kind === Codes.terminalOutputCommandStart) {
      for (let end = index + 2; end < text.length; end++) {
        if (text[end] === Codes.terminalOutputBell)
          return end + 1;
        if (text[end] === Codes.terminalOutputEscape && end + 1 < text.length && text[end + 1] === Codes.terminalOutputStringTerminator)
          return end + 2;
      }
      return null;
    }
    let end = index + 1;
    while (end < text.length && TerminalOutputReader.isIntermediate(text.charCodeAt(end)))
      end++;
    return end >= text.length ? null : end + 1;
  }

  private apply(text: string): void {
    const parameters = text.split(Codes.terminalOutputSgrSeparator);
    const codes = parameters.map(t => TerminalOutputReader.codeOf(t.replace(Codes.terminalOutputSgrSubParameters, String.empty)));
    let skipped = 0;
    for (const [index, parameter] of parameters.entries()) {
      const code = TerminalOutputReader.codeOf(parameter.replace(Codes.terminalOutputSgrSubParameters, String.empty));
      const subs = parameter.split(Codes.terminalOutputSgrSubSeparator).slice(1).map(t => TerminalOutputReader.codeOf(t));
      if (skipped > 0)
        skipped--;
      else if (code === Codes.terminalOutputReset) {
        this.foreground = TerminalOutputRun.defaultColor;
        this.background = TerminalOutputRun.defaultColor;
        this.style = 0;
      }
      else if (code >= Codes.terminalOutputForegroundFirst && code <= Codes.terminalOutputForegroundLast)
        this.foreground = code - Codes.terminalOutputForegroundFirst;
      else if (code >= Codes.terminalOutputBrightForegroundFirst && code <= Codes.terminalOutputBrightForegroundLast)
        this.foreground = code - Codes.terminalOutputBrightForegroundFirst + Codes.terminalOutputBrightOffset;
      else if (code === Codes.terminalOutputForegroundDefault)
        this.foreground = TerminalOutputRun.defaultColor;
      else if (code >= Codes.terminalOutputBackgroundFirst && code <= Codes.terminalOutputBackgroundLast)
        this.background = code - Codes.terminalOutputBackgroundFirst;
      else if (code >= Codes.terminalOutputBrightBackgroundFirst && code <= Codes.terminalOutputBrightBackgroundLast)
        this.background = code - Codes.terminalOutputBrightBackgroundFirst + Codes.terminalOutputBrightOffset;
      else if (code === Codes.terminalOutputBackgroundDefault)
        this.background = TerminalOutputRun.defaultColor;
      else if (code === Codes.terminalOutputForegroundExtended || code === Codes.terminalOutputBackgroundExtended) {
        const read = subs.length > 0 ? TerminalOutputReader.colorOf(TerminalOutputReader.colorCodesOf(subs), 0) : TerminalOutputReader.colorOf(codes, index + 1);
        if (!Object.isNull(read.color)) {
          if (code === Codes.terminalOutputForegroundExtended)
            this.foreground = read.color;
          else
            this.background = read.color;
        }
        skipped = subs.length > 0 ? 0 : read.read;
      }
      else {
        const style = code === Codes.terminalOutputUnderline && subs[0] === Codes.terminalOutputReset ? Codes.terminalOutputUnderlineOff : code;
        this.style = (this.style | (Codes.terminalOutputStyleSets.get(style) ?? 0)) & ~(Codes.terminalOutputStyleClears.get(style) ?? 0);
      }
    }
  }

  private static codeOf(text: string): number {
    return text.length === 0 ? Codes.terminalOutputReset : Number(text);
  }

  // A colon color's codes as the semicolon form reads them: 38:2:<color space>:<red>:<green>:<blue> drops its color space.
  private static colorCodesOf(subs: readonly number[]): readonly number[] {
    return subs[0] === Codes.terminalOutputRgbColor && subs.length > Codes.terminalOutputRgbChannels + 1
      ? [Codes.terminalOutputRgbColor, ...subs.slice(-Codes.terminalOutputRgbChannels)]
      : subs;
  }

  private add(text: string): void {
    this.line += text;
    const last = this.runs.at(-1);
    const isSame = !Object.isUndefined(last) && last.foreground === this.foreground && last.background === this.background && last.style === this.style;
    if (isSame)
      this.runs[this.runs.length - 1] = new TerminalOutputRun(last.length + text.length, this.foreground, this.background, this.style);
    else
      this.runs.push(new TerminalOutputRun(text.length, this.foreground, this.background, this.style));
  }

  private lineOf(): TerminalOutputLine {
    let count = this.runs.length;
    while (count > 0 && TerminalOutputReader.isPlain(this.runs[count - 1]))
      count--;
    return new TerminalOutputLine(this.line, false, this.runs.slice(0, count));
  }

  private static colorOf(codes: readonly number[], index: number): TerminalOutputColorRead {
    const kind = codes[index];
    if (kind === Codes.terminalOutputIndexedColor) {
      const color = codes[index + 1];
      const isColor = !Object.isUndefined(color) && Number.isSafeInteger(color) && color >= 0 && color < Resources.terminalOutputPaletteSize;
      return new TerminalOutputColorRead(isColor ? color : null, 2);
    }
    if (kind === Codes.terminalOutputRgbColor) {
      const channels = codes.slice(index + 1, index + 1 + Codes.terminalOutputRgbChannels);
      const isColor = channels.length === Codes.terminalOutputRgbChannels && channels.every(t => Number.isSafeInteger(t) && t >= 0 && t <= 255);
      const [red = 0, green = 0, blue = 0] = channels;
      return new TerminalOutputColorRead(isColor ? TerminalOutputRun.rgb(red, green, blue) : null, 1 + Codes.terminalOutputRgbChannels);
    }
    return new TerminalOutputColorRead(null, 1);
  }

  private static isPlain(run: TerminalOutputRun | undefined): boolean {
    return !Object.isUndefined(run) && run.foreground === TerminalOutputRun.defaultColor && run.background === TerminalOutputRun.defaultColor && run.style === 0;
  }

  private static isFinal(code: number): boolean {
    return code >= Codes.terminalOutputFinalFirst && code <= Codes.terminalOutputFinalLast;
  }

  private static isIntermediate(code: number): boolean {
    return code >= Codes.terminalOutputIntermediateFirst && code <= Codes.terminalOutputIntermediateLast;
  }

  private static isShown(code: number, character: string | undefined): boolean {
    return character === Codes.terminalOutputTab || (code > Codes.terminalOutputControlLast && code !== Codes.terminalOutputDelete);
  }
}
