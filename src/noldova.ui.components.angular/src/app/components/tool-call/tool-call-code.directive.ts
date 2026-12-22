/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import { DestroyRef, Directive, ElementRef, ErrorHandler, PLATFORM_ID, type ResourceRef, type Signal, afterRenderEffect, computed, effect, inject, input, resource }
  from "@angular/core";

import "@noldova/context.core";

import type { ICodeHighlighter } from "../../interfaces/i-code-highlighter.js";
import { CodeHighlighterTokens } from "../../models/code-highlighter-tokens.js";
import { CodeLines } from "../../models/code-lines.js";
import type { CodeToken } from "../../models/code-token.js";
import { CodeTokensRequest } from "../../models/code-tokens-request.js";
import { ToolCallNumberedCode } from "../../models/tool-call-numbered-code.js";
import { CodeHighlights } from "../../services/code-highlights.js";

// Shows a tool call's code, its input's or its output's, in the element as a code block's lines, colored in its language by the app's
// code highlighting, which leaves it plain without one; null leaves the element to its own content. Numbered code keeps each line's
// number prefix plain and colors the rest of the line as if the prefix weren't there.
@Directive({ selector: "[nolToolCallCode]" })
export class ToolCallCodeDirective {
  private readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly highlighter: ICodeHighlighter | null = inject(CodeHighlighterTokens.highlighter);
  private readonly isInBrowser: boolean = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly lines: CodeLines = new CodeLines(inject(DOCUMENT), inject(CodeHighlights));
  private readonly errors: ErrorHandler = inject(ErrorHandler);
  private readonly numberedCode: Signal<ToolCallNumberedCode | null> = computed(() => {
    const code = this.code();
    return this.numbered() && !Object.isNull(code) ? new ToolCallNumberedCode(code) : null;
  });
  private readonly tokens: ResourceRef<readonly CodeToken[] | undefined> = resource({
    params: () => {
      const code = this.numberedCode()?.code ?? this.code();
      const highlighter = this.highlighter;
      const language = highlighter?.languageNamed(this.language()) ?? null;
      return !this.isInBrowser || Object.isNull(code) || Object.isNull(highlighter) || Object.isNull(language) ? undefined : new CodeTokensRequest(code, language, highlighter);
    },
    loader: ({ params, abortSignal }) => params.highlighter.tokensAsync(params.code, params.language, abortSignal)
  });

  public readonly code = input.required<string | null>({ alias: "nolToolCallCode" });
  public readonly language = input<string | null>(null, { alias: "nolToolCallCodeLanguage" });
  public readonly settled = input<boolean>(true, { alias: "nolToolCallCodeSettled" });
  public readonly numbered = input<boolean>(false, { alias: "nolToolCallCodeNumbered" });

  public constructor() {
    afterRenderEffect(() => this.show());
    effect(() => {
      const error = this.tokens.error();
      if (!Object.isUndefined(error))
        this.errors.handleError(error);
    });
    inject(DestroyRef).onDestroy(() => this.lines.clear());
  }

  // Writes the code while it is drawn, since a virtual list measures a row as soon as it has drawn it, before any work after the render.
  protected ngOnInit(): void {
    this.show();
  }

  private show(): void {
    const code = this.code();
    if (Object.isNull(code))
      this.lines.clear();
    else
      this.lines.show(this.element, code, this.shownTokens(), this.settled());
  }

  private shownTokens(): readonly CodeToken[] | undefined {
    if (!this.tokens.hasValue())
      return undefined;
    const numbered = this.numberedCode();
    return Object.isNull(numbered) ? this.tokens.value() : numbered.tokensOf(this.tokens.value());
  }
}
