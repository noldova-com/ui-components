/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { isPlatformBrowser } from "@angular/common";
import {
  Component, DOCUMENT, DestroyRef, ElementRef, PLATFORM_ID, type ResourceRef, type Signal, ViewEncapsulation, type WritableSignal, afterRenderEffect, computed, contentChild, effect, inject, input,
  linkedSignal, output, resource, untracked
} from "@angular/core";
import type { MarkdownIt } from "markdown-it";

import "@noldova/context.core";

import { MarkdownNodeKind } from "../../enums/markdown-node-kind.js";
import type { ShellRunState } from "../../enums/shell-run-state.js";
import type { ILinkReferenceSource } from "../../interfaces/i-link-reference-source.js";
import type { IMarkdownParser } from "../../interfaces/i-markdown.parser.js";
import type { ITimeSource } from "../../interfaces/i-time-source.js";
import { ClockTokens } from "../../models/clock-tokens.js";
import type { LinkMenuEvent } from "../../models/link-menu-event.js";
import type { LinkOpenEvent } from "../../models/link-open-event.js";
import { MarkdownNode } from "../../models/markdown.node.js";
import { MarkdownReader } from "../../models/markdown.reader.js";
import { MarkdownFilePaths } from "../../models/markdown-file-paths.js";
import { MarkdownLink } from "../../models/markdown-link.js";
import { MarkdownLinkSchemes } from "../../models/markdown-link-schemes.js";
import { MarkdownImages } from "../../models/markdown-images.js";
import { MarkdownMentions } from "../../models/markdown-mentions.js";
import { MarkdownPieces } from "../../models/markdown-pieces.js";
import { MarkdownPlainText } from "../../models/markdown-plain-text.js";
import { MarkdownReveal } from "../../models/markdown-reveal.js";
import { MarkdownShellRunner } from "../../models/markdown-shell-runner.js";
import { MarkdownViewContext } from "../../models/markdown-view-context.js";
import { MarkdownViewTokens } from "../../models/markdown-view-tokens.js";
import { MediaTokens } from "../../models/media-tokens.js";
import type { MentionCandidate } from "../../models/mention-candidate.js";
import type { ShellRun } from "../../models/shell-run.js";
import { ShellRunBlocks } from "../../models/shell-run-blocks.js";
import { MarkdownMathRenderer } from "../../services/markdown-math.renderer.js";
import { ShellRunOutputDirective } from "../code-block/shell-run-output.directive.js";
import { MarkdownViewResources } from "./markdown-view.resources.js";
import { MessageImageDirective } from "../message/message-image.directive.js";
import { MarkdownViewNodesComponent } from "./markdown-view-nodes.component.js";

@Component({
  selector: "nol-markdown-view",
  imports: [MarkdownViewNodesComponent],
  templateUrl: "./markdown-view.component.html",
  styleUrl: "./markdown-view.component.css",
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: MarkdownViewTokens.mentions, useFactory: (): Signal<MarkdownMentions> => {
    const view = inject(MarkdownViewComponent);
    return computed(() => new MarkdownMentions(view.mentions(), view.mentionNames()));
  } }, { provide: MarkdownViewTokens.images, useFactory: (): MarkdownImages => new MarkdownImages() },
  { provide: MarkdownViewTokens.fileLinks, useFactory: (): Signal<boolean> => inject(MarkdownViewComponent).fileLinks },
  { provide: MarkdownViewTokens.folderLinks, useFactory: (): Signal<ReadonlySet<string>> => inject(MarkdownViewComponent).folderLinks },
  { provide: MarkdownViewTokens.references, useFactory: (): Signal<ILinkReferenceSource | null> => inject(MarkdownViewComponent).references },
  { provide: MarkdownViewTokens.streaming, useFactory: (): Signal<boolean> => inject(MarkdownViewComponent).streaming },
  { provide: MarkdownViewTokens.shellRunner, useFactory: (): MarkdownShellRunner => {
    const view = inject(MarkdownViewComponent);
    return new MarkdownShellRunner(computed(() => view.shellRuns() && !view.streaming()), t => view.shellRun.emit(t), inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
  } }, { provide: MarkdownViewContext, useFactory: (): MarkdownViewContext => new MarkdownViewContext() },
  { provide: ShellRunBlocks, useFactory: (): ShellRunBlocks => inject(ShellRunBlocks, { skipSelf: true, optional: true }) ?? new ShellRunBlocks() }],
  host: {
    "class": "nol-markdown-view",
    "[class.nol-markdown-gradual]": "gradual()",
    "[attr.data-nol-fills-above]": "isFilling() ? '' : null"
  }
})
export class MarkdownViewComponent {
  private readonly markdown: IMarkdownParser | null = inject(MarkdownViewTokens.parser);
  private readonly reader: MarkdownReader = new MarkdownReader();
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly isInBrowser: boolean = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly timeSource: ITimeSource = inject(ClockTokens.timeSource);
  private readonly reveal: MarkdownReveal | null = this.isInBrowser ? new MarkdownReveal(this.host, inject(MediaTokens.queries), inject(DOCUMENT)) : null;
  private readonly image: Signal<MessageImageDirective | undefined> = contentChild(MessageImageDirective, { descendants: false });
  private readonly shellRunOutput: Signal<ShellRunOutputDirective | undefined> = contentChild(ShellRunOutputDirective, { descendants: false });
  private readonly outerImages: MarkdownImages = inject(MarkdownViewTokens.images, { skipSelf: true });
  private readonly mathRenderer: MarkdownMathRenderer = inject(MarkdownMathRenderer);
  private readonly messagePaths: MarkdownFilePaths | null = inject(MarkdownViewTokens.filePaths);
  private readonly filePaths: Signal<readonly string[]> = computed(() => this.fileLinks() ? [...MarkdownViewComponent.filesIn(this.nodes())] : [], { equal: MarkdownFilePaths.isSame });
  private isMathRequested: boolean = false;
  private pieceAt: number = Number.NEGATIVE_INFINITY;
  private readonly loadedParser: MarkdownIt | undefined = this.markdown?.parser();
  private readonly parser: ResourceRef<MarkdownIt | null | undefined> = resource({
    params: () => Object.isUndefined(this.loadedParser) ? true : undefined,
    loader: () => Object.isNull(this.markdown) ? Promise.resolve(null) : this.markdown.parserAsync()
  });

  protected readonly nodes: Signal<readonly MarkdownNode[]> = computed(() => {
    const parser = this.loadedParser ?? (this.parser.hasValue() ? this.parser.value() : undefined);
    if (Object.isNull(parser) || Object.isUndefined(parser))
      return [MarkdownNode.textOf(MarkdownNodeKind.Plain, Object.isNull(parser) || Object.isNull(this.markdown) ? this.text() : MarkdownPlainText.of(this.text()))];
    return this.reader.read(parser, this.text(), this.streaming(), this.linkSchemes(), this.math(), this.fileLinks(),
      this.references());
  });
  protected readonly pieces: WritableSignal<MarkdownPieces> = linkedSignal<readonly MarkdownNode[], MarkdownPieces>({
    source: () => this.nodes(),
    computation: (nodes, previous) => this.gradual() && !this.streaming() && this.isInBrowser
      ? this.piecesOf(nodes, previous?.value ?? null)
      : MarkdownPieces.whole(nodes, this.text())
  });
  // Set while pieces come in above what shows, and until the frame after the last of them, whose growth the list measures in the frame that draws it.
  protected readonly isFilling: WritableSignal<boolean> = linkedSignal<boolean, boolean>({
    source: () => this.pieces().start > 0,
    computation: (isPartial, previous) => isPartial || (previous?.value ?? false)
  });

  public readonly text = input.required<string>();
  public readonly streaming = input<boolean>(false);
  public readonly entering = input<boolean>(false);
  public readonly paced = input<boolean>(false);
  public readonly revealBurst = input<number>(0);
  public readonly gradual = input<boolean>(false);
  public readonly fromEnd = input<boolean>(false);
  public readonly mentions = input<readonly MentionCandidate[]>([]);
  public readonly mentionNames = input<boolean>(true);
  public readonly linkActivate = output<string>();
  public readonly linkOpen = output<LinkOpenEvent>();
  public readonly linkMenu = output<LinkMenuEvent>();
  public readonly fileLinks = input<boolean>(false);
  public readonly linkSchemes = input<MarkdownLinkSchemes>(MarkdownLinkSchemes.none);
  public readonly fileActivate = output<string>();
  public readonly folderLinks = input<ReadonlySet<string>>(new Set());
  public readonly references = input<ILinkReferenceSource | null>(null);
  public readonly filePathsChange = output<readonly string[]>();
  public readonly shellRuns = input<boolean>(false);
  public readonly math = input<boolean>(true);
  public readonly shellRun = output<ShellRun>();
  public readonly shellRunStates = input<ReadonlyMap<number, ShellRunState>>(new Map());
  public readonly shellRunOutputs = input<ReadonlySet<number>>(new Set());

  public constructor() {
    afterRenderEffect(() => this.reveal?.follow(this.streaming(), this.entering(), this.paced(), this.revealBurst()));
    afterRenderEffect(onCleanup => {
      if (!this.pieces().isWhole)
        onCleanup(this.timeSource.frame(() => this.drawNext()));
      else if (this.isFilling())
        onCleanup(this.timeSource.frame(() => this.isFilling.set(false)));
    });
    const blocks = inject(ShellRunBlocks);
    effect(() => blocks.setUndrawn(this.host, this.pieces().codeBlocksAbove));
    inject(DestroyRef).onDestroy(() => blocks.setUndrawn(this.host, 0));
    let drawn = String.empty;
    effect(() => {
      const text = this.text();
      if (!text.startsWith(drawn))
        this.reveal?.replace();
      drawn = text;
    });
    let emitted: readonly string[] = [];
    effect(() => {
      const paths = this.filePaths();
      untracked(() => {
        this.messagePaths?.set(this.host, paths);
        if (!MarkdownFilePaths.isSame(paths, emitted)) {
          emitted = paths;
          this.filePathsChange.emit(paths);
        }
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.reveal?.destroy();
      this.messagePaths?.delete(this.host);
    });
    inject(MarkdownViewTokens.images, { self: true }).take(computed(() => this.image()?.template ?? this.outerImages.template()));
    if (Object.isNull(inject(ShellRunBlocks, { skipSelf: true, optional: true })))
      inject(ShellRunBlocks, { self: true }).take(this.shellRunStates, this.shellRunOutputs, computed(() => this.shellRunOutput()?.template ?? null));
    effect(() => {
      this.text();
      if (!Object.isNull(this.markdown) && untracked(() => this.parser.hasValue() && Object.isNull(this.parser.value())))
        this.parser.reload();
    });
    effect(() => {
      if (!this.isMathRequested && !Object.isNull(this.markdown) && this.math() && this.streaming() && MarkdownViewResources.markdownMathOpenPattern.test(this.text())) {
        this.isMathRequested = true;
        void this.mathRenderer.loadAsync();
      }
    });
  }

  private static filesIn(nodes: readonly MarkdownNode[], files: Set<string> = new Set()): Set<string> {
    for (const node of nodes) {
      const file = node.kind === MarkdownNodeKind.Link ? MarkdownLink.fileOf(node.href) : null;
      if (Object.isNull(file))
        MarkdownViewComponent.filesIn(node.children, files);
      else
        files.add(file);
    }
    return files;
  }

  // Which end comes first is read as a text starts, so one that is partly drawn goes on from the end it began at.
  private piecesOf(nodes: readonly MarkdownNode[], previous: MarkdownPieces | null): MarkdownPieces {
    const isHalfway = !Object.isNull(previous) && !previous.isWhole && previous.isStartOf(this.text());
    const isFromEnd = isHalfway ? previous.start > 0 : untracked(this.fromEnd);
    return isFromEnd ? MarkdownPieces.last(nodes, this.text(), previous) : MarkdownPieces.first(nodes, this.text(), previous);
  }

  private drawNext(): void {
    const now = this.timeSource.elapsed();
    const took = now - this.pieceAt;
    this.pieceAt = now;
    this.pieces.update(t => t.next(took));
  }

  protected activate(open: LinkOpenEvent): void {
    const path = MarkdownLink.fileOf(open.url);
    if (Object.isNull(path)) {
      this.linkActivate.emit(open.url);
      this.linkOpen.emit(open);
    }
    else
      this.fileActivate.emit(path);
  }

  protected openMenu(menu: LinkMenuEvent): void {
    if (menu.isReference || Object.isNull(MarkdownLink.fileOf(menu.url)))
      this.linkMenu.emit(menu);
  }
}
