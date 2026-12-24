/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentRef, DOCUMENT, DestroyRef, EnvironmentInjector, Injectable, createComponent, inject } from "@angular/core";

import "@noldova/context.core";

import { MarkdownViewComponent } from "../components/markdown-view/markdown-view.component.js";
import { MarkdownNodeKind } from "../enums/markdown-node-kind.js";
import type { IMarkdownParser } from "../interfaces/i-markdown.parser.js";
import type { MarkdownNode } from "../models/markdown.node.js";
import { MarkdownReader } from "../models/markdown.reader.js";
import type { MarkdownLightElement } from "../models/markdown-light-element.js";
import type { MarkdownLightTextOptions } from "../models/markdown-light-text-options.js";
import { MarkdownLink } from "../models/markdown-link.js";
import { MarkdownMentions } from "../models/markdown-mentions.js";
import { MarkdownRuns } from "../models/markdown-runs.js";
import { MarkdownViewTokens } from "../models/markdown-view-tokens.js";
import type { MentionCandidate } from "../models/mention-candidate.js";
import { DomResources } from "../../dom-resources.js";
import { Resources } from "../../resources.js";
import { CodeAdvance } from "./code-advance.js";
import { MarkdownLightTextResources } from "./markdown-light-text.resources.js";

// Draws a text as MarkdownViewComponent does, as plain elements without components, listeners of their own or colors in code, for rows that pass by too
// fast to be used. What it can't draw at the same size and place, it refuses. It keeps one real view from its first text on, since the page holds a
// component's styles only while one of it is there, and copies from it the parts that have a component of their own.
@Injectable({ providedIn: "root" })
export class MarkdownLightText {
  private readonly document: Document = inject(DOCUMENT);
  private readonly injector: EnvironmentInjector = inject(EnvironmentInjector);
  private readonly markdown: IMarkdownParser | null = inject(MarkdownViewTokens.parser);
  private readonly advance: CodeAdvance = inject(CodeAdvance);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  private readonly reader: MarkdownReader = new MarkdownReader();
  private sample: ComponentRef<MarkdownViewComponent> | null = null;
  private checks: number = 0;
  private codeBlocks: number = 0;
  private mentions: MarkdownMentions = MarkdownMentions.none;
  private mentionsNames: boolean = true;

  public draw(text: string, options: MarkdownLightTextOptions): HTMLElement | null {
    const parser = this.markdown?.parser();
    if (Object.isNull(parser) || Object.isUndefined(parser))
      return null;
    if (options.mentions !== this.mentions.candidates || options.mentionNames !== this.mentionsNames) {
      this.mentions = new MarkdownMentions(options.mentions, options.mentionNames);
      this.mentionsNames = options.mentionNames;
    }
    const nodes = this.reader.read(parser, text, false, options.linkSchemes, options.math, options.fileLinks, options.references);
    this.keepSample();
    this.codeBlocks = 0;
    const blocks = this.element(MarkdownLightTextResources.markdownLightBlocks);
    if (!this.fill(blocks, nodes, options, true))
      return null;
    for (const type of MarkdownLightTextResources.markdownLightLinkEvents)
      blocks.addEventListener(type, event => event.preventDefault());
    return blocks;
  }

  private fill(parent: Element, nodes: readonly MarkdownNode[], options: MarkdownLightTextOptions, isTop: boolean = false): boolean {
    const runs = MarkdownRuns.of(nodes, null, isTop);
    if (Object.isNull(runs))
      return this.addAll(parent, nodes, options);
    return runs.every(run => {
      const element = this.element(isTop ? MarkdownLightTextResources.markdownLightBlockRun : MarkdownLightTextResources.markdownLightRun);
      if (isTop && run.endsInText)
        element.classList.add(MarkdownLightTextResources.markdownLightEndsInTextClass);
      parent.append(element);
      return this.addAll(element, run.nodes, options);
    });
  }

  private addAll(parent: Element, nodes: readonly MarkdownNode[], options: MarkdownLightTextOptions): boolean {
    if (nodes.some(t => t.isUnbroken && Resources.markdownTextKinds.has(t.kind)))
      parent.classList.add(MarkdownLightTextResources.markdownLightUnbrokenClass);
    return nodes.every(t => this.add(parent, t, options));
  }

  private add(parent: Element, node: MarkdownNode, options: MarkdownLightTextOptions): boolean {
    switch (node.kind) {
      case MarkdownNodeKind.Text:
        this.addText(parent, node);
        return true;
      case MarkdownNodeKind.InlineCode:
        return this.addInlineCode(parent, node);
      case MarkdownNodeKind.Link:
        return this.addLink(parent, node, options);
      case MarkdownNodeKind.Code:
        return this.addCode(parent, node, options);
      default:
        return this.addElement(parent, node, options);
    }
  }

  private addElement(parent: Element, node: MarkdownNode, options: MarkdownLightTextOptions): boolean {
    const drawn = MarkdownLightTextResources.markdownLightElements.get(node.kind);
    if (Object.isUndefined(drawn))
      return false;
    const element = this.element(drawn);
    switch (node.kind) {
      case MarkdownNodeKind.Heading:
        element.role = MarkdownLightTextResources.markdownLightHeadingRole;
        element.ariaLevel = String(node.value);
        element.dataset[MarkdownLightTextResources.markdownLightHeadingLevel] = String(node.value);
        break;
      case MarkdownNodeKind.OrderedList:
        element.setAttribute(MarkdownLightTextResources.markdownLightListStart, String(node.value));
        break;
      case MarkdownNodeKind.TaskItem:
        element.append(this.taskMark(node.value === 1));
        break;
      case MarkdownNodeKind.Plain:
        element.textContent = node.text;
        element.classList.toggle(MarkdownLightTextResources.markdownLightUnbrokenClass, node.isUnbroken);
        break;
      case MarkdownNodeKind.TableHeaderCell:
      case MarkdownNodeKind.TableCell:
        element.style.textAlign = node.align ?? String.empty;
        break;
    }
    if (node.kind === MarkdownNodeKind.Table) {
      const table = this.element(MarkdownLightTextResources.markdownLightTable);
      table.append(element);
      parent.append(table);
    }
    else
      parent.append(element);
    return this.fill(element, node.children, options);
  }

  private addText(parent: Element, node: MarkdownNode): void {
    if (!this.mentions.marksNames) {
      parent.append(node.text);
      return;
    }
    for (const part of this.mentions.partsOf(node))
      if (Object.isNull(part.mention))
        parent.append(part.text);
      else
        parent.append(this.mention(part.text, part.mention));
  }

  private addInlineCode(parent: Element, node: MarkdownNode): boolean {
    const code = this.copy(MarkdownLightTextResources.markdownLightInlineCodeSelector);
    code.textContent = node.text;
    parent.append(code);
    return true;
  }

  private addLink(parent: Element, node: MarkdownNode, options: MarkdownLightTextOptions): boolean {
    const text = MarkdownLightText.textOf(node);
    const id = MarkdownLink.mentionIdOf(node.href);
    if (!Object.isNull(id)) {
      const mention = this.mentions.byId(id);
      parent.append(Object.isNull(mention) ? text : this.mention(text, mention));
      return true;
    }
    if (!Object.isNull(options.references?.find(node.href, text)?.() ?? null) || options.fileLinks && !Object.isNull(MarkdownLink.fileOf(node.href)))
      return false;
    if (MarkdownLink.isPath(node.href)) {
      const plain = this.element(MarkdownLightTextResources.markdownLightPlainLink);
      parent.append(plain);
      return this.fill(plain, node.children, options);
    }
    const link = this.document.createElement(MarkdownLightTextResources.markdownLightLinkTag);
    link.className = MarkdownLightTextResources.markdownLightLinkClass;
    link.href = node.href;
    link.draggable = false;
    parent.append(link);
    return this.fill(link, node.children, options);
  }

  private addCode(parent: Element, node: MarkdownNode, options: MarkdownLightTextOptions): boolean {
    const index = this.codeBlocks++;
    if (Object.isNull(this.advance.ratio) || options.shellRunOutputs.has(index)
      || options.shellRuns && DomResources.shellLanguages.has(node.language?.trim().toLowerCase() ?? String.empty))
      return false;
    const block = this.copy(MarkdownLightTextResources.markdownLightCodeBlockSelector);
    block.style.setProperty(MarkdownLightTextResources.markdownLightAdvanceProperty, this.advance.ratio);
    block.style.setProperty(DomResources.codeScrollbarHeightProperty, MarkdownLightTextResources.markdownLightNoHeight);
    const language = MarkdownLightText.one(block, MarkdownLightTextResources.markdownLightCodeLanguageSelector);
    if (String.isNullOrEmpty(node.language))
      language.remove();
    else
      language.textContent = node.language;
    const body = MarkdownLightText.one(block, MarkdownLightTextResources.markdownLightCodeBodySelector);
    body.style.overflow = MarkdownLightTextResources.markdownLightCodeOverflow;
    if (!Object.isNull(options.codeHeight))
      body.style.maxHeight = MarkdownLightTextResources.formatMarkdownLightHeight(options.codeHeight);
    MarkdownLightText.one(body, MarkdownLightTextResources.markdownLightCodeSelector).textContent = Object.isNull(options.codeHeight) ? node.text
      : MarkdownLightText.linesOf(node.text, Math.ceil(options.codeHeight / MarkdownLightTextResources.markdownLightLowestCodeLine));
    parent.append(block, this.copy(MarkdownLightTextResources.markdownLightRunOutputSelector));
    return true;
  }

  private taskMark(isDone: boolean): HTMLElement {
    const mark = this.copy(isDone ? MarkdownLightTextResources.markdownLightDoneSelector : MarkdownLightTextResources.markdownLightOpenSelector);
    if (isDone) {
      const id = MarkdownLightTextResources.formatMarkdownLightCheckId(this.checks++);
      MarkdownLightText.one(mark, MarkdownLightTextResources.markdownLightMaskSelector).id = id;
      MarkdownLightText.one(mark, MarkdownLightTextResources.markdownLightMaskedSelector)
        .setAttribute(MarkdownLightTextResources.markdownLightMaskAttribute, MarkdownLightTextResources.formatMarkdownLightMask(id));
    }
    return mark;
  }

  private mention(text: string, mention: MentionCandidate): HTMLElement {
    const element = this.element(mention.unavailable ? MarkdownLightTextResources.markdownLightUnavailableMention : MarkdownLightTextResources.markdownLightMention);
    element.textContent = text;
    return element;
  }

  private element({ name, style }: MarkdownLightElement): HTMLElement {
    const element = this.document.createElement(name);
    if (style.length > 0)
      element.className = style;
    return element;
  }

  private copy(selector: string): HTMLElement {
    return MarkdownLightText.one(this.keepSample().location.nativeElement as HTMLElement, selector).cloneNode(true) as HTMLElement;
  }

  private keepSample(): ComponentRef<MarkdownViewComponent> {
    if (!Object.isNull(this.sample))
      return this.sample;
    const sample = createComponent(MarkdownViewComponent, { environmentInjector: this.injector });
    this.destroyRef.onDestroy(() => sample.destroy());
    sample.setInput(MarkdownLightTextResources.markdownLightTextInput, MarkdownLightTextResources.markdownLightSample);
    sample.changeDetectorRef.detectChanges();
    this.sample = sample;
    return sample;
  }

  private static one(root: Element, selector: string): HTMLElement {
    return root.querySelector(selector) as HTMLElement;
  }

  private static linesOf(text: string, count: number): string {
    return text.split(Resources.markdownLineBreak, count).join(Resources.markdownLineBreak);
  }

  private static textOf(node: MarkdownNode): string {
    return node.children.map(t => t.text || MarkdownLightText.textOf(t)).join(String.empty);
  }
}
