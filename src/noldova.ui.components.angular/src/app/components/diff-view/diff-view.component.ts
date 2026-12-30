/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  Component, ElementRef, Injector, type Signal, ViewEncapsulation, computed, effect, inject, input, model, output, untracked
} from "@angular/core";

import "@noldova/context.core";

import { AnnouncementPoliteness } from "../../enums/announcement-politeness.js";
import { ChipKind } from "../../enums/chip-kind.js";
import { DiffExpandDirection } from "../../enums/diff-expand-direction.js";
import { DiffLayout } from "../../enums/diff-layout.js";
import { DiffReviewState } from "../../enums/diff-review-state.js";
import { DiffSide } from "../../enums/diff-side.js";
import { DiffBinary } from "../../models/diff-binary.js";
import { DiffCollapseLimit } from "../../models/diff-collapse-limit.js";
import { DiffContextRequest } from "../../models/diff-context-request.js";
import type { DiffFile } from "../../models/diff-file.js";
import { DiffFileReview } from "../../models/diff-file-review.js";
import type { DiffHunk } from "../../models/diff-hunk.js";
import { DiffLineReference } from "../../models/diff-line-reference.js";
import { DiffReviewRequest } from "../../models/diff-review-request.js";
import type { DiffShortcut } from "../../models/diff-shortcut.js";
import { RowAnswer } from "../../models/row-answer.js";
import { Announcer } from "../../services/announcer.js";
import { Resources } from "../../../resources.js";
import { WordWrapResources } from "../../../word-wrap-resources.js";
import { ChipComponent } from "../chip/chip.component.js";
import { DiffLinesFrameDirective } from "../diff-lines/diff-lines-frame.directive.js";
import { DiffLinesComponent } from "../diff-lines/diff-lines.component.js";
import { DiffViewResources } from "./diff-view.resources.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { TemplateViewDirective } from "../template-view/template-view.directive.js";
import { ToolbarButtonComponent } from "../toolbar-button/toolbar-button.component.js";
import { ToolbarItemDirective } from "../toolbar/toolbar-item.directive.js";
import { ToolbarDirective } from "../toolbar/toolbar.directive.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";

@Component({
  selector: "nol-diff-view",
  imports: [ChipComponent, DiffLinesComponent, DiffLinesFrameDirective, IconButtonComponent, TemplateViewDirective, ToolbarButtonComponent, ToolbarDirective, ToolbarItemDirective, TooltipDirective],
  templateUrl: "./diff-view.component.html",
  styleUrl: "./diff-view.component.css",
  encapsulation: ViewEncapsulation.None,
  host: {
    "class": "nol-diff-view",
    "role": "region",
    "[attr.aria-label]": "label()",
    "[attr.aria-keyshortcuts]": "hasShortcuts() ? keyShortcuts : null",
    "[class.nol-diff-view-wrapped]": "wrapped()",
    "[class.nol-diff-view-side-by-side]": "isSideBySide()",
    "[class.nol-diff-view-opens-files]": "canOpenFiles()",
    "(keydown)": "runShortcut($event)"
  }
})
export class DiffViewComponent {
  public static readonly shortcuts: readonly DiffShortcut[] = DiffViewResources.diffShortcuts;

  private static nextId: number = 0;

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly answer: RowAnswer = new RowAnswer(this.host, inject(Injector));
  private readonly announcer: Announcer = inject(Announcer);
  private readonly requested: Set<string> = new Set();
  private readonly actedOn: Map<string, string> = new Map();
  private readonly changeMoves: ReadonlyMap<string, () => void> = new Map([
    [Resources.arrowDownKey, () => this.nextChange()],
    [Resources.arrowUpKey, () => this.previousChange()]
  ]);
  private readonly fileMoves: ReadonlyMap<string, () => void> = new Map([
    [Resources.arrowDownKey, () => this.nextFile()],
    [Resources.arrowUpKey, () => this.previousFile()]
  ]);
  private reviewTexts: ReadonlyMap<string, string> | null = null;
  private nextRequest: number = 0;

  protected readonly id: string = `${DiffViewResources.diffIdPrefix}${DiffViewComponent.nextId++}`;
  protected readonly resources: typeof Resources = Resources;
  protected readonly wrapResources: typeof WordWrapResources = WordWrapResources;
  protected readonly partResources: typeof DiffViewResources = DiffViewResources;
  protected readonly chipKinds: typeof ChipKind = ChipKind;
  protected readonly directions: typeof DiffExpandDirection = DiffExpandDirection;
  protected readonly states: typeof DiffReviewState = DiffReviewState;
  protected readonly undecided: DiffReviewState = DiffReviewState.Undecided;
  protected readonly keyShortcuts: string = DiffViewResources.diffShortcuts.map(t => t.keys).join(" ");

  public readonly files = input.required<readonly DiffFile[]>();
  public readonly label = input.required<string>();
  public readonly layout = model<DiffLayout>(DiffLayout.Unified);
  public readonly wrapped = model<boolean>(false);
  public readonly readOnly = input<boolean>(false);
  public readonly canOpenFiles = input<boolean>(true);
  public readonly reviews = input<ReadonlyMap<string, DiffFileReview>>(new Map());
  public readonly answeredRequests = input<ReadonlySet<string>>(new Set());
  public readonly collapsed = model<ReadonlySet<string>>(new Set());
  public readonly revealed = model<ReadonlySet<string>>(new Set());
  public readonly collapseLimit = input<DiffCollapseLimit>(DiffCollapseLimit.standard);
  public readonly hasShortcuts = input<boolean>(true);
  public readonly reviewRequested = output<DiffReviewRequest>();
  public readonly fileOpenRequested = output<DiffLineReference>();
  public readonly contextRequested = output<DiffContextRequest>();
  public readonly fileExpanded = output<string>();
  public readonly lineCommentRequested = output<DiffLineReference>();

  protected readonly isSideBySide: Signal<boolean> = computed(() => this.layout() === DiffLayout.SideBySide);

  public constructor() {
    effect(() => {
      this.files();
      untracked(() => this.answer.arrive());
    });
    effect(() => {
      const pending = this.files().filter(t => t.content.isPending);
      const collapsed = this.collapsed();
      for (const id of [...this.requested].filter(t => !pending.some(file => file.id === t)))
        this.requested.delete(id);
      for (const file of pending.filter(t => !collapsed.has(t.id) && !this.requested.has(t.id))) {
        this.requested.add(file.id);
        this.fileExpanded.emit(file.id);
      }
    });
    effect(() => this.announceReviews(this.files(), this.reviews(), this.answeredRequests()));
  }

  public nextChange(): void {
    this.step(Resources.diffHunkLinesSelector, true);
  }

  public previousChange(): void {
    this.step(Resources.diffHunkLinesSelector, false);
  }

  public nextFile(): void {
    this.step(DiffViewResources.diffFileToggleSelector, true);
  }

  public previousFile(): void {
    this.step(DiffViewResources.diffFileToggleSelector, false);
  }

  public focusFirstFile(): boolean {
    const first = this.host.querySelector<HTMLElement>(DiffViewResources.diffFileToggleSelector);
    if (Object.isNull(first))
      return false;
    first.focus();
    return true;
  }

  protected rangeOf(hunk: DiffHunk): string {
    if (!hunk.isNumbered)
      return hunk.section ?? String.empty;
    return `${DiffViewResources.formatDiffHunkRange(hunk.oldStart, hunk.oldLength, hunk.newStart, hunk.newLength)} ${hunk.section ?? String.empty}`;
  }

  protected reviewOf(file: DiffFile): DiffFileReview {
    return this.reviews().get(file.id) ?? DiffFileReview.undecided;
  }

  protected binaryOf(file: DiffFile): DiffBinary | null {
    return file.content instanceof DiffBinary ? file.content : null;
  }

  protected fileStateOf(file: DiffFile): DiffReviewState | null {
    return this.reviewOf(file).stateOf(file.content.hunks.map(t => t.id));
  }

  protected review(file: DiffFile, hunk: DiffHunk | null, state: DiffReviewState): void {
    const id = `${this.id}${DiffViewResources.diffReviewIdInfix}${this.nextRequest++}`;
    this.actedOn.set(id, file.id);
    this.reviewRequested.emit(new DiffReviewRequest(id, file.id, hunk?.id ?? null, state));
  }

  protected toggleFile(file: DiffFile): void {
    this.collapsed.update(t => DiffViewComponent.toggled(t, file.id));
  }

  protected reveal(file: DiffFile): void {
    this.revealed.update(t => new Set([...t, file.id]));
  }

  protected toggleLayout(): void {
    this.layout.update(t => t === DiffLayout.SideBySide ? DiffLayout.Unified : DiffLayout.SideBySide);
  }

  protected toggleWrap(): void {
    this.wrapped.update(t => !t);
  }

  protected openFile(file: DiffFile): void {
    const [line] = file.content.hunks.filter(t => t.isNumbered).flatMap(t => t.lines);
    this.fileOpenRequested.emit(Object.isUndefined(line) ? new DiffLineReference(file.id, 1, DiffSide.New) : new DiffLineReference(file.id, line.numberOn(line.side), line.side));
  }

  protected expand(file: DiffFile, hunk: DiffHunk, direction: DiffExpandDirection): void {
    this.answer.await();
    this.contextRequested.emit(new DiffContextRequest(file.id, hunk.id, direction));
  }

  protected moveBetweenFiles(event: KeyboardEvent, toggle: HTMLElement): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const toggles = Array.from(this.host.querySelectorAll<HTMLElement>(DiffViewResources.diffFileToggleSelector));
    const index = toggles.indexOf(toggle);
    const targets: Readonly<Record<string, HTMLElement | undefined>> = {
      [Resources.arrowDownKey]: toggles[index + 1],
      [Resources.arrowUpKey]: toggles[index - 1],
      [Resources.homeKey]: toggles[0],
      [Resources.endKey]: toggles[toggles.length - 1]
    };
    const target = targets[event.key];
    if (Object.isUndefined(target))
      return;
    event.preventDefault();
    target.focus();
  }

  protected runShortcut(event: KeyboardEvent): void {
    const move = (event.shiftKey ? this.fileMoves : this.changeMoves).get(event.key);
    if (!this.hasShortcuts() || !event.altKey || event.ctrlKey || event.metaKey || Object.isUndefined(move))
      return;
    event.preventDefault();
    move();
  }

  private step(selector: string, isForward: boolean): void {
    const targets = Array.from(this.host.querySelectorAll<HTMLElement>(selector));
    const active = this.host.ownerDocument.activeElement;
    const isInside = !Object.isNull(active) && this.host.contains(active);
    const position = isForward ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
    const candidates = isInside ? targets.filter(t => !t.contains(active) && (t.compareDocumentPosition(active) & position) !== 0) : targets;
    const target = isForward ? candidates[0] : candidates[candidates.length - 1];
    if (Object.isUndefined(target))
      return;
    const focus = target.querySelector<HTMLElement>(DiffViewResources.diffChangedCellSelector) ?? target.querySelector<HTMLElement>(Resources.diffCellSelector) ?? target;
    focus.focus();
  }

  private announceReviews(files: readonly DiffFile[], reviews: ReadonlyMap<string, DiffFileReview>, answeredRequests: ReadonlySet<string>): void {
    const texts = new Map<string, string>();
    const changes: string[] = [];
    const answeredFiles = new Set<string>();
    for (const id of answeredRequests) {
      const fileId = this.actedOn.get(id);
      if (!Object.isUndefined(fileId)) {
        this.actedOn.delete(id);
        answeredFiles.add(fileId);
      }
    }
    for (const file of files) {
      const review = reviews.get(file.id) ?? DiffFileReview.undecided;
      const fileText = DiffViewResources.formatDiffReviewText(review.stateOf(file.content.hunks.map(t => t.id)));
      texts.set(file.id, fileText);
      const hunkChanges: string[] = [];
      file.content.hunks.forEach((hunk, index) => {
        const key = `${file.id}\n${hunk.id}`;
        const text = DiffViewResources.diffReviewTexts[review.hunkState(hunk.id)];
        texts.set(key, text);
        if (DiffViewComponent.hasChanged(this.reviewTexts, key, text))
          hunkChanges.push(DiffViewResources.formatDiffReviewChange(DiffViewResources.formatDiffHunkSubject(Resources.formatDiffHunkLabel(index + 1, file.content.hunks.length), file.path), text));
      });
      const fileChanges = DiffViewComponent.hasChanged(this.reviewTexts, file.id, fileText) ? [DiffViewResources.formatDiffReviewChange(file.path, fileText)] : hunkChanges;
      if (answeredFiles.has(file.id))
        changes.push(...fileChanges);
    }
    this.reviewTexts = texts;
    for (const change of changes)
      this.announcer.announce(change, AnnouncementPoliteness.Polite);
  }

  private static hasChanged(texts: ReadonlyMap<string, string> | null, key: string, text: string): boolean {
    const previous = texts?.get(key);
    return !Object.isUndefined(previous) && previous !== text;
  }

  private static toggled(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
    const next = new Set(ids);
    if (!next.delete(id))
      next.add(id);
    return next;
  }
}
