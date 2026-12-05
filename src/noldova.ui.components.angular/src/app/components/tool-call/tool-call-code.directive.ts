/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import { DestroyRef, Directive, ElementRef, ErrorHandler, PLATFORM_ID, type ResourceRef, afterRenderEffect, effect, inject, input, resource } from "@angular/core";

import "@noldova/context.core";

import type { ICodeHighlighter } from "../../interfaces/i-code-highlighter.js";
import { CodeHighlighterTokens } from "../../models/code-highlighter-tokens.js";
import { CodeLines } from "../../models/code-lines.js";
import type { CodeToken } from "../../models/code-token.js";
import { CodeTokensRequest } from "../../models/code-tokens-request.js";
import { CodeHighlights } from "../../services/code-highlights.js";

// Shows a tool call's code, its input's or its output's, in the element as a code block's lines, colored in its language by the app's
// code highlighting, which leaves it plain without one; null leaves the element to its own content.
@Directive({ selector: "[nolToolCallCode]" })
export class ToolCallCodeDirective {
  private readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly highlighter: ICodeHighlighter | null = inject(CodeHighlighterTokens.highlighter);
  private readonly isInBrowser: boolean = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly lines: CodeLines = new CodeLines(inject(DOCUMENT), inject(CodeHighlights));
  private readonly errors: ErrorHandler = inject(ErrorHandler);
  private readonly tokens: ResourceRef<readonly CodeToken[] | undefined> = resource({
    params: () => {
      const code = this.code();
      const highlighter = this.highlighter;
      const language = highlighter?.languageNamed(this.language()) ?? null;
      return !this.isInBrowser || Object.isNull(code) || Object.isNull(highlighter) || Object.isNull(language) ? undefined : new CodeTokensRequest(code, language, highlighter);
    },
    loader: ({ params, abortSignal }) => params.highlighter.tokensAsync(params.code, params.language, abortSignal)
  });

  public readonly code = input.required<string | null>({ alias: "nolToolCallCode" });
  public readonly language = input<string | null>(null, { alias: "nolToolCallCodeLanguage" });
  public readonly settled = input<boolean>(true, { alias: "nolToolCallCodeSettled" });

  public constructor() {
    afterRenderEffect(() => {
      const code = this.code();
      if (Object.isNull(code))
        this.lines.clear();
      else
        this.lines.show(this.element, code, this.tokens.hasValue() ? this.tokens.value() : undefined, this.settled());
    });
    effect(() => {
      const error = this.tokens.error();
      if (!Object.isUndefined(error))
        this.errors.handleError(error);
    });
    inject(DestroyRef).onDestroy(() => this.lines.clear());
  }
}
