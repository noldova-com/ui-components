/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { isPlatformBrowser } from "@angular/common";
import { DOCUMENT, DestroyRef, ElementRef, ErrorHandler, PLATFORM_ID, type ResourceRef, type Signal, type WritableSignal, afterNextRender, afterRenderEffect, computed, effect, inject,
  linkedSignal, resource, signal } from "@angular/core";

import "@noldova/context.core";

import { AnnouncementPoliteness } from "../../enums/announcement-politeness.js";
import { CopyState } from "../../enums/copy-state.js";
import { ShellRunState } from "../../enums/shell-run-state.js";
import type { ICodeBlockSource } from "../../interfaces/i-code-block-source.js";
import type { ICodeHighlighter } from "../../interfaces/i-code-highlighter.js";
import type { IResizeObservers } from "../../interfaces/i-resize-observers.js";
import type { ITimeSource } from "../../interfaces/i-time-source.js";
import { ClockTokens } from "../../models/clock-tokens.js";
import type { CodeBlockElements } from "../../models/code-block-elements.js";
import { CodeHighlighterTokens } from "../../models/code-highlighter-tokens.js";
import { CodeLines } from "../../models/code-lines.js";
import { CodeLinesResources } from "../../models/code-lines.resources.js";
import { CodeShown } from "../../models/code-shown.js";
import { CodeShownSource } from "../../models/code-shown-source.js";
import type { CodeToken } from "../../models/code-token.js";
import { CodeTokensRequest } from "../../models/code-tokens-request.js";
import type { DrawnMeasures } from "../../models/drawn-measures.js";
import type { IconName } from "../../models/icon-name.js";
import { ResizeTokens } from "../../models/resize-tokens.js";
import { ScrollEndFollower } from "../../models/scroll-end-follower.js";
import { ShellRun } from "../../models/shell-run.js";
import { ShellRunBlocks } from "../../models/shell-run-blocks.js";
import { VirtualListTokens } from "../../models/virtual-list-tokens.js";
import { Announcer } from "../../services/announcer.js";
import { ClipboardWriter } from "../../services/clipboard-writer.js";
import { CodeAdvance } from "../../services/code-advance.js";
import { CodeHighlights } from "../../services/code-highlights.js";
import { CopyResources } from "../../../copy-resources.js";
import { DomResources } from "../../../dom-resources.js";
import { WordWrapResources } from "../../../word-wrap-resources.js";
import { CodeBlockResources } from "./code-block.resources.js";

// What a code block does, shared by CodeBlockComponent, whose toolbar's buttons take TooltipDirective, and SiteCodeBlockComponent, whose
// buttons take LazyTooltipDirective; each keeps the same template and styles and builds one of these in its injection context.
export class CodeBlockBehavior {
  private readonly source: ICodeBlockSource;
  private readonly elements: CodeBlockElements;
  private readonly clipboard: ClipboardWriter = inject(ClipboardWriter);
  private readonly announcer: Announcer = inject(Announcer);
  private readonly errors: ErrorHandler = inject(ErrorHandler);
  private readonly highlighter: ICodeHighlighter | null = inject(CodeHighlighterTokens.highlighter);
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly drawnMeasures: DrawnMeasures | null = inject(VirtualListTokens.drawnMeasures, { optional: true });
  private readonly advance: CodeAdvance = inject(CodeAdvance);
  private readonly blocks: ShellRunBlocks | null = inject(ShellRunBlocks, { optional: true });
  private readonly lines: CodeLines = new CodeLines(inject(DOCUMENT), inject(CodeHighlights));
  private readonly copyState: WritableSignal<CopyState> = signal(CopyState.Ready);
  private readonly loadedTokens: Signal<readonly CodeToken[] | undefined> = computed(() => {
    const highlighter = this.highlighter;
    const language = highlighter?.languageNamed(this.source.language()) ?? null;
    return Object.isNull(highlighter) || Object.isNull(language) ? undefined : highlighter.tokens(this.source.code(), language);
  });
  private readonly shown: Signal<CodeShown> = linkedSignal<CodeShownSource, CodeShown>({
    source: () => new CodeShownSource(this.source.code(), this.loadedTokens() ?? (this.tokens.hasValue() ? this.tokens.value() : undefined), this.tokens.isLoading()),
    computation: ({ code, tokens, isLoading }, previous) => {
      const shown = previous?.value;
      return !Object.isUndefined(shown) && Object.isUndefined(tokens) && isLoading && !Object.isUndefined(shown.tokens) && code.startsWith(shown.code) ? new CodeShown(shown.code, shown.tokens) : new CodeShown(code, tokens);
    }
  });
  private readonly timeSource: ITimeSource = inject(ClockTokens.timeSource);
  private readonly observers: IResizeObservers = inject(ResizeTokens.observers);
  private cancelCopy: (() => void) | null = null;
  private isDestroyed: boolean = false;
  private grewStreaming: boolean = false;
  private readonly follower: ScrollEndFollower = new ScrollEndFollower(CodeBlockResources.codeBlockFollowDistance);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  public readonly isInBrowser: boolean = isPlatformBrowser(inject(PLATFORM_ID));

  public readonly lineResources: typeof CodeLinesResources = CodeLinesResources;
  public readonly wrapResources: typeof WordWrapResources = WordWrapResources;
  public readonly partResources: typeof CodeBlockResources = CodeBlockResources;
  public readonly runStates: typeof ShellRunState = ShellRunState;
  public readonly advanceRatio: WritableSignal<string | null> = signal(null);
  public readonly scrollbarHeight: WritableSignal<string | null> = signal(null);
  public readonly isCopied: Signal<boolean> = computed(() => this.copyState() === CopyState.Copied);
  public readonly copyGlyph: Signal<IconName> = computed(() => CopyResources.copyGlyphs[this.copyState()]);
  public readonly copyLabel: Signal<string> = computed(() => CopyResources.copyLabels[this.copyState()]);
  public readonly runLanguage: Signal<string | null> = computed(() => {
    const language = this.source.language()?.trim() ?? null;
    return this.source.runnable() && !Object.isNull(language) && DomResources.shellLanguages.has(language.toLowerCase()) ? language : null;
  });
  public readonly serverLines: Signal<readonly string[]> = computed(() => CodeLines.split(this.source.code()));
  public readonly shownRunState: Signal<ShellRunState> = computed(() => Object.isNull(this.blocks) ? this.source.runState() : this.blocks.stateOf(this.block()));

  public readonly block: Signal<number> = Object.isNull(this.blocks) ? signal(0).asReadonly() : this.blocks.indexOf(this.host);

  public readonly tokens: ResourceRef<readonly CodeToken[] | undefined> = resource({
    params: () => {
      const highlighter = this.highlighter;
      const language = highlighter?.languageNamed(this.source.language()) ?? null;
      return !this.isInBrowser || Object.isNull(highlighter) || Object.isNull(language) || !Object.isUndefined(this.loadedTokens()) ? undefined : new CodeTokensRequest(this.source.code(), language, highlighter);
    },
    loader: ({ params, abortSignal }) => params.highlighter.tokensAsync(params.code, params.language, abortSignal)
  });

  public constructor(source: ICodeBlockSource, elements: CodeBlockElements) {
    this.source = source;
    this.elements = elements;
    this.destroyRef.onDestroy(() => {
      this.isDestroyed = true;
      this.clearCopyTimer();
      this.lines.clear();
      this.blocks?.delete(this.host);
    });
    afterNextRender(() => this.blocks?.add(this.host));
    effect(() => {
      const error = this.tokens.error();
      if (!Object.isUndefined(error))
        this.errors.handleError(error);
    });
    afterRenderEffect(() => {
      this.showLines();
      this.grewStreaming ||= this.source.streaming();
    });
    afterNextRender(() => {
      const measureAfterLayout = this.observers.create(() => {
        this.measureAdvance();
        this.scrollbarHeight.set(this.readScrollbar());
        this.followEnd();
      });
      this.destroyRef.onDestroy(() => measureAfterLayout.disconnect());
      for (const element of [this.elements.text(), this.elements.advanceOne(), this.elements.advanceRun()])
        measureAfterLayout.observe(element.nativeElement);
      // A sideways scrollbar that takes room grows the body's border box as the line starts to scroll, and shrinks it as
      // the line stops, so the block measures the bar again each time.
      measureAfterLayout.observe(this.elements.body().nativeElement, { box: "border-box" });
    });
  }

  // Writes the block's text while it is drawn, which its component asks for once its view is there: a virtual list measures a row as soon as it has
  // drawn it, before any work after the render, and would take a block without its text for the row's height. The list measures the scrollbar first
  // too, with every other block it drew, so that all of them take one layout. A block that isn't laid out yet measures its scrollbar after the layout.
  public draw(): void {
    if (!this.isInBrowser)
      return;
    this.showLines();
    this.drawnMeasures?.add(() => {
      const height = this.elements.body().nativeElement.offsetHeight > 0 ? this.readScrollbar() : null;
      return () => {
        this.showScrollbar(height);
        return false;
      };
    });
  }

  public follow(body: HTMLElement): void {
    this.follower.see(body);
  }

  public toggleWrap(): void {
    this.source.wrapped.update(t => !t);
  }

  public runLabel(language: string): string {
    switch (this.shownRunState()) {
      case ShellRunState.Running:
        return CodeBlockResources.formatShellRunRunningLabel(language);
      case ShellRunState.Ended:
        return CodeBlockResources.formatShellRunAgainLabel(language);
      default:
        return CodeBlockResources.formatShellRunLabel(language);
    }
  }

  public runCode(language: string): void {
    this.source.run.emit(new ShellRun(this.source.code(), language, Math.max(this.block(), 0)));
  }

  public copy(): void {
    this.clipboard.writeTextAsync(this.source.code()).then(
      t => this.showCopy(t ? CopyState.Copied : CopyState.Failed),
      (error: unknown) => {
        this.showCopy(CopyState.Failed);
        this.errors.handleError(error);
      });
  }

  private showLines(): void {
    this.lines.show(this.elements.text().nativeElement, this.source.code(), this.shown().tokens, !this.source.streaming());
  }

  private measureAdvance(): void {
    const run = this.elements.advanceRun().nativeElement.getBoundingClientRect().width;
    if (run > 0) {
      const ratio = String(this.elements.advanceOne().nativeElement.getBoundingClientRect().width * CodeBlockResources.codeAdvanceSample.length / run);
      this.advanceRatio.set(ratio);
      this.advance.ratio = ratio;
    }
  }

  // The room the body's sideways scrollbar takes: none while the line fits, or where the scrollbar lies over the code, as
  // a phone's does. The code's bottom padding gives up as much, so a block is as tall whether its line fits or scrolls.
  private readScrollbar(): string {
    const body = this.elements.body().nativeElement;
    return `${String(body.offsetHeight - body.clientHeight)}px`;
  }

  // Writes the height at once too, since the list measures the row before the binding is drawn.
  private showScrollbar(height: string | null): void {
    if (Object.isNull(height))
      return;
    this.scrollbarHeight.set(height);
    this.host.style.setProperty(DomResources.codeScrollbarHeightProperty, height);
  }

  private followEnd(): void {
    if (this.source.code().length > 0 && (this.grewStreaming || this.source.streaming()))
      this.follower.follow(this.elements.body().nativeElement);
    this.grewStreaming = false;
  }

  // A copy that settles once the block is gone shows and announces nothing, and sets no timer.
  private showCopy(state: CopyState): void {
    if (this.isDestroyed)
      return;
    this.clearCopyTimer();
    this.copyState.set(state);
    this.announcer.announce(CopyResources.copyLabels[state], AnnouncementPoliteness.Polite);
    this.cancelCopy = this.timeSource.after(() => {
      this.cancelCopy = null;
      this.copyState.set(CopyState.Ready);
    }, CopyResources.copyFeedbackDuration);
  }

  private clearCopyTimer(): void {
    this.cancelCopy?.();
    this.cancelCopy = null;
  }
}
