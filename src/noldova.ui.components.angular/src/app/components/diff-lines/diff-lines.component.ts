/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  Component, DestroyRef, ElementRef, ErrorHandler, Injector, type Signal, ViewEncapsulation, type WritableSignal, afterNextRender, afterRenderEffect, computed, effect, inject, input, model, signal
} from "@angular/core";

import "@noldova/context.core";

import { ButtonVariant } from "../../enums/button-variant.js";
import { DiffLayout } from "../../enums/diff-layout.js";
import { DiffLineKind } from "../../enums/diff-line-kind.js";
import { DiffSide } from "../../enums/diff-side.js";
import type { ICodeHighlighter } from "../../interfaces/i-code-highlighter.js";
import { CodeHighlighterTokens } from "../../models/code-highlighter-tokens.js";
import type { CodeLanguage } from "../../models/code-language.js";
import { CodeToken } from "../../models/code-token.js";
import { DiffBinary } from "../../models/diff-binary.js";
import type { DiffChange } from "../../models/diff-change.js";
import { DiffCollapseLimit } from "../../models/diff-collapse-limit.js";
import type { DiffFile } from "../../models/diff-file.js";
import type { DiffHunk } from "../../models/diff-hunk.js";
import type { DiffLine } from "../../models/diff-line.js";
import type { DiffLinePair } from "../../models/diff-line-pair.js";
import { DiffLinePairs } from "../../models/diff-line-pairs.js";
import { DiffLineReference } from "../../models/diff-line-reference.js";
import { DiffWordChanges } from "../../models/diff-word-changes.js";
import { Resources } from "../../../resources.js";
import { ButtonComponent } from "../button/button.component.js";
import { DiffCodeDirective } from "./diff-code.directive.js";
import { DiffLinesFrameDirective } from "./diff-lines-frame.directive.js";
import { DiffLinesResources } from "./diff-lines.resources.js";
import { LateSpinnerComponent } from "../spinner/late-spinner.component.js";
import { TemplateViewDirective } from "../template-view/template-view.directive.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";

@Component({
  selector: "nol-diff-lines",
  imports: [ButtonComponent, DiffCodeDirective, LateSpinnerComponent, TemplateViewDirective, TooltipDirective],
  templateUrl: "./diff-lines.component.html",
  styleUrl: "./diff-lines.component.css",
  encapsulation: ViewEncapsulation.None,
  host: {
    "class": "nol-diff-lines",
    "[attr.role]": "frame === null ? partResources.diffLinesRole : null",
    "[attr.aria-label]": "frame === null ? label() : null",
    "[class.nol-diff-lines-framed]": "frame !== null",
    "[class.nol-diff-lines-wrapped]": "wrapped()",
    "[class.nol-diff-lines-side-by-side]": "isSideBySide()"
  }
})
export class DiffLinesComponent {
  private static readonly noTokens: readonly CodeToken[] = [];
  private static readonly noChanges: readonly DiffChange[] = [];

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector: Injector = inject(Injector);
  private readonly highlighter: ICodeHighlighter | null = inject(CodeHighlighterTokens.highlighter);
  private readonly errors: ErrorHandler = inject(ErrorHandler);
  private readonly tokenizing: Map<DiffHunk, AbortController> = new Map();
  private readonly tokenized: WeakSet<DiffHunk> = new WeakSet();
  private readonly lineTokens: Readonly<Record<DiffSide, WeakMap<DiffLine, readonly CodeToken[]>>> = { [DiffSide.Old]: new WeakMap(), [DiffSide.New]: new WeakMap() };
  private readonly tokenVersion: WritableSignal<number> = signal(0);
  private readonly pairCache: WeakMap<DiffHunk, readonly DiffLinePair[]> = new WeakMap();
  private readonly compared: WeakSet<DiffHunk> = new WeakSet();
  private readonly lineChanges: WeakMap<DiffLine, readonly DiffChange[]> = new WeakMap();

  protected readonly frame: DiffLinesFrameDirective | null = inject(DiffLinesFrameDirective, { self: true, optional: true });
  protected readonly resources: typeof Resources = Resources;
  protected readonly partResources: typeof DiffLinesResources = DiffLinesResources;
  protected readonly sides: typeof DiffSide = DiffSide;
  protected readonly numberSides: readonly DiffSide[] = [DiffSide.Old, DiffSide.New];
  protected readonly contextKind: DiffLineKind = DiffLineKind.Context;
  protected readonly secondary: ButtonVariant = ButtonVariant.Secondary;

  public readonly file = input.required<DiffFile>();
  public readonly label = input.required<string>();
  public readonly layout = input<DiffLayout>(DiffLayout.Unified);
  public readonly wrapped = input<boolean>(false);
  public readonly collapseLimit = input<DiffCollapseLimit>(DiffCollapseLimit.standard);
  public readonly revealed = model<boolean>(false);

  protected readonly isSideBySide: Signal<boolean> = computed(() => this.layout() === DiffLayout.SideBySide);
  protected readonly isHeld: Signal<boolean> = computed(() => !this.revealed() && this.collapseLimit().isExceededBy(this.file().content));
  protected readonly binaryDetail: Signal<string | null> = computed(() => {
    const content = this.file().content;
    return content instanceof DiffBinary ? content.detail : null;
  });
  protected readonly lineKeys: Signal<string | null> = computed(() => {
    if (Object.isNull(this.frame))
      return null;
    return this.frame.canOpenFiles() ? DiffLinesResources.diffLineKeys : DiffLinesResources.diffCommentKeys;
  });

  public constructor() {
    inject(DestroyRef).onDestroy(() => this.tokenizing.forEach(t => t.abort()));
    effect(() => {
      const highlighter = this.highlighter;
      if (Object.isNull(highlighter))
        return;
      const file = this.file();
      const language = this.isHeld() ? null : highlighter.languageNamed(file.language);
      const shown = new Set<DiffHunk>();
      if (!Object.isNull(language))
        for (const hunk of file.content.hunks) {
          shown.add(hunk);
          if (!this.tokenized.has(hunk))
            this.tokenize(highlighter, hunk, language);
        }
      for (const [hunk, tokenizing] of this.tokenizing)
        if (!shown.has(hunk)) {
          tokenizing.abort();
          this.tokenizing.delete(hunk);
          this.tokenized.delete(hunk);
        }
    });
    afterRenderEffect(() => {
      this.file();
      this.layout();
      this.isHeld();
      const stops = Object.isNull(this.frame) ? [this.host] : Array.from(this.host.querySelectorAll<HTMLElement>(Resources.diffHunkLinesSelector));
      for (const lines of stops) {
        const cells = Array.from(lines.querySelectorAll<HTMLElement>(Resources.diffCellSelector));
        for (const cell of cells.filter(t => !t.hasAttribute(DiffLinesResources.tabIndexAttribute)))
          cell.tabIndex = -1;
        const [first] = cells;
        if (!Object.isUndefined(first) && !cells.some(t => t.tabIndex === 0))
          first.tabIndex = 0;
      }
    });
  }

  protected pairsOf(hunk: DiffHunk): readonly DiffLinePair[] {
    const cached = this.pairCache.get(hunk);
    if (!Object.isUndefined(cached))
      return cached;
    const pairs = DiffLinePairs.of(hunk.lines);
    this.pairCache.set(hunk, pairs);
    return pairs;
  }

  protected tokensOf(line: DiffLine, side: DiffSide): readonly CodeToken[] {
    this.tokenVersion();
    return this.lineTokens[side].get(line) ?? DiffLinesComponent.noTokens;
  }

  protected changesOf(hunk: DiffHunk, line: DiffLine): readonly DiffChange[] {
    if (!this.compared.has(hunk)) {
      this.compared.add(hunk);
      for (const { oldLine, newLine } of this.pairsOf(hunk))
        if (!Object.isNull(oldLine) && !Object.isNull(newLine) && oldLine !== newLine) {
          const changes = DiffWordChanges.of(oldLine.text, newLine.text);
          this.lineChanges.set(oldLine, changes.oldChanges);
          this.lineChanges.set(newLine, changes.newChanges);
        }
    }
    return this.lineChanges.get(line) ?? DiffLinesComponent.noChanges;
  }

  protected signOf(line: DiffLine): string {
    return DiffLinesResources.diffLineSigns[line.kind];
  }

  protected nameOf(hunk: DiffHunk, line: DiffLine, side: DiffSide): string {
    const name = DiffLinesResources.diffLineNames[line.kind];
    return hunk.isNumbered ? DiffLinesResources.formatDiffLineName(name, line.numberOn(side)) : name;
  }

  protected kindClassOf(line: DiffLine): string {
    return DiffLinesResources.diffLineClasses[line.kind];
  }

  protected reveal(event: Event): void {
    const hadFocus = event.currentTarget === this.host.ownerDocument.activeElement;
    this.revealed.set(true);
    if (hadFocus)
      afterNextRender(() => this.host.querySelector<HTMLElement>(DiffLinesResources.diffLineStopSelector)?.focus(), { injector: this.injector });
  }

  protected openLine(line: DiffLine, side: DiffSide): void {
    if (this.frame?.canOpenFiles() === true)
      this.frame.lineOpenRequested.emit(new DiffLineReference(this.file().id, line.numberOn(side), side));
  }

  protected comment(line: DiffLine, side: DiffSide): void {
    this.frame?.lineCommentRequested.emit(new DiffLineReference(this.file().id, line.numberOn(side), side));
  }

  protected activate(event: FocusEvent): void {
    const cell = event.currentTarget as HTMLElement;
    for (const other of Array.from(this.stopOf(cell).querySelectorAll<HTMLElement>(DiffLinesResources.diffLineStopSelector)))
      other.tabIndex = -1;
    cell.tabIndex = 0;
  }

  protected handleCellKey(event: KeyboardEvent, hunk: DiffHunk, line: DiffLine, side: DiffSide): void {
    if (event.altKey || event.ctrlKey || event.metaKey)
      return;
    if (event.key === Resources.enterKey) {
      if (Object.isNull(this.frame) || !hunk.isNumbered || (!event.shiftKey && !this.frame.canOpenFiles()))
        return;
      event.preventDefault();
      if (event.shiftKey)
        this.comment(line, side);
      else
        this.openLine(line, side);
      return;
    }
    const cell = event.currentTarget as HTMLElement;
    const cells = Array.from(this.stopOf(cell).querySelectorAll<HTMLElement>(Resources.diffCellSelector));
    const index = cells.indexOf(cell);
    const targets: Readonly<Record<string, HTMLElement | undefined>> = {
      [Resources.arrowDownKey]: cells[index + 1],
      [Resources.arrowUpKey]: cells[index - 1],
      [Resources.homeKey]: cells[0],
      [Resources.endKey]: cells[cells.length - 1]
    };
    const target = event.shiftKey ? undefined : targets[event.key];
    if (Object.isUndefined(target))
      return;
    event.preventDefault();
    target.focus();
  }

  private stopOf(cell: HTMLElement): HTMLElement {
    return Object.isNull(this.frame) ? this.host : cell.closest<HTMLElement>(Resources.diffHunkLinesSelector) ?? this.host;
  }

  private tokenize(highlighter: ICodeHighlighter, hunk: DiffHunk, language: CodeLanguage): void {
    this.tokenized.add(hunk);
    const tokenizing = new AbortController();
    const waits: Promise<void>[] = [];
    for (const side of this.numberSides) {
      const lines = hunk.lines.filter(t => t.hasNumberOn(side));
      const code = lines.map(t => t.text).join(DiffLinesResources.diffLineSeparator);
      const loaded = highlighter.tokens(code, language);
      if (!Object.isUndefined(loaded))
        this.place(lines, side, loaded);
      else
        waits.push(highlighter.tokensAsync(code, language, tokenizing.signal).then(
          tokens => {
            if (!tokenizing.signal.aborted)
              this.place(lines, side, tokens);
          },
          (error: unknown) => this.errors.handleError(error)));
    }
    if (waits.length === 0)
      return;
    this.tokenizing.set(hunk, tokenizing);
    void Promise.all(waits).then(() => {
      if (!tokenizing.signal.aborted)
        this.tokenizing.delete(hunk);
    });
  }

  private place(lines: readonly DiffLine[], side: DiffSide, tokens: readonly CodeToken[]): void {
    let next = 0;
    let start = 0;
    for (const line of lines) {
      const end = start + line.text.length;
      const own: CodeToken[] = [];
      for (let token = tokens[next]; !Object.isUndefined(token) && token.start <= end; token = tokens[++next])
        own.push(new CodeToken(token.start - start, token.text, token.kind));
      this.lineTokens[side].set(line, own);
      start = end + DiffLinesResources.diffLineSeparator.length;
    }
    this.tokenVersion.update(t => t + 1);
  }
}
