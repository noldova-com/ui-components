/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

export class MarkdownSelectionResources {
  public static readonly lineBreak: string = "\n";
  public static readonly paragraphBreak: string = "\n\n";
  public static readonly space: string = " ";
  public static readonly backtick: string = "`";
  public static readonly codeFenceLength: number = 3;
  public static readonly quoteMark: string = ">";
  public static readonly headingMark: string = "#";
  public static readonly bulletMarker: string = "- ";
  public static readonly openTaskMarker: string = "- [ ] ";
  public static readonly doneTaskMarker: string = "- [x] ";
  public static readonly rule: string = "---";
  public static readonly emphasisMark: string = "*";
  public static readonly strongMark: string = "**";
  public static readonly strikethroughMark: string = "~~";
  public static readonly highestHeading: number = 6;

  public static readonly inlineSelector: string = "a, b, code, del, em, i, s, strong, .nol-markdown-math";
  public static readonly preformattedSelector: string = "pre";
  public static readonly tablePartSelector: string = "table, thead, tbody, tfoot, tr";
  public static readonly tableSelector: string = "table";
  public static readonly rowSelector: string = "tr";
  public static readonly cellSelector: string = "th, td";
  public static readonly headerCellSelector: string = "th";
  public static readonly listSelector: string = "ul, ol";
  public static readonly listOrTableSelector: string = "ul, ol, table";
  public static readonly itemSelector: string = "li";
  // What holds one line or one paragraph of text, so a display formula in it has no lines of its own.
  public static readonly lineSelector: string = "p, h1, h2, h3, h4, h5, h6, th, td";
  public static readonly paragraphSelector: string = ":scope > p";
  public static readonly headingSelector: string = "h1, h2, h3, h4, h5, h6, [role='heading']";
  public static readonly quoteSelector: string = "blockquote";
  public static readonly ruleSelector: string = "hr";
  public static readonly mathSelector: string = ".nol-markdown-math";
  public static readonly displayMathClass: string = "nol-markdown-math-display";
  public static readonly mathSourceSelector: string = "annotation[encoding='application/x-tex']";
  public static readonly taskClass: string = "nol-markdown-task";
  public static readonly doneTaskSelector: string = ":scope > .nol-markdown-task-done";
  // Where text is Markdown: a view's blocks and a message's body, but not the output of a command run from a code block in them.
  public static readonly markdownSelector: string = ".nol-markdown-blocks, .nol-message-run-content, nol-shell-run-output";
  public static readonly outputSelector: string = "nol-shell-run-output";
  public static readonly codeHeaderSelector: string = ".nol-code-block-header";
  public static readonly codeLanguageSelector: string = ":scope > .nol-code-block-header > .nol-code-block-language";
  public static readonly emphasisSelector: string = "em, i";
  public static readonly strongSelector: string = "b, strong";
  public static readonly strikethroughSelector: string = "del, s";
  public static readonly codeSelector: string = "code";

  public static readonly levelAttribute: string = "aria-level";
  public static readonly addressAttribute: string = "href";
  public static readonly sourceAttribute: string = "src";

  public static readonly noDisplay: string = "none";
  public static readonly contentsDisplay: string = "contents";
  public static readonly inlineDisplay: string = "inline";
  public static readonly notSelectable: string = "none";
  public static readonly visible: string = "visible";
  public static readonly collapsedSpace: string = "collapse";

  public static readonly codeEdgePattern: RegExp = /^\n+|\n+$/gu;
  public static readonly spacePattern: RegExp = /[ \t\r\n]+/gu;
  public static readonly edgePattern: RegExp = /^(\s*)(.*?)(\s*)$/su;
  public static readonly lineEndPattern: RegExp = /[ \t]+$/gmu;
  public static readonly backtickPattern: RegExp = /`+/gu;
  public static readonly pipePattern: RegExp = /\|/gu;
  public static readonly escapedPipe: string = "\\|";
  public static readonly languagePattern: RegExp = /^[\w+#.-]+$/u;
  public static readonly webAddressPattern: RegExp = /^https?:/iu;
  // A web address Markdown finds in plain text as a whole. Any other one is written as a link.
  public static readonly bareAddressPattern: RegExp = /^https?:\/\/[a-z\d-]+(?:\.[a-z\d-]+)*(?::\d+)?(?:[/?#](?!.*[-.,;?]{2})[\w/.%~?=&#:+@,;-]*(?<=[\w/]))?$/iu;
  public static readonly beforeAddressPattern: RegExp = /(?:^|[^\w.+-])$/u;
  public static readonly afterAddressPattern: RegExp = /^(?:$|[.,;!?)]?(?:\s|$))/u;
  public static readonly beforeDollarPattern: RegExp = /(?:^|[^$])$/u;
  public static readonly afterDollarPattern: RegExp = /^(?!\d)/u;
  // A formula that has a dollar, or a backslash at its end, which would take the closing dollar.
  public static readonly bracketedMathPattern: RegExp = /\$|\\$/u;
  // A formula's comments, its line breaks, and the signs after a backslash, which start neither.
  public static readonly mathLinePattern: RegExp = /\\[^\n]|%[^\n]*\n?|\n/gu;
  public static readonly bracketedAddressPattern: RegExp = /[\s()]/u;
  // Signs Markdown would read as marks: a backslash before a sign or before a line's end and its spaces, a backtick, a dollar, a star or an
  // underscore that can open or close emphasis, tildes side by side, a bracket that can start a link, a definition or a task, and the start of
  // a tag or an entity. Only a bracket that closes with no other one inside, before text that makes it none of these, stays as it is.
  // A sign at the text's edge can pair with one in the text beside it, so it counts too.
  public static readonly signPattern: RegExp = /\\(?=[!-/:-@[-`{-~]|[ \t]*(?:\n|$))|`|\$|(?<!\s)\*|\*(?!\s)|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])|~(?=~|$)|(?<=~|^)~|\[(?![^[\]]*\](?![([:]|$))|\[(?=[ xX]\]\s)|<(?=[A-Za-z/!?]|$)|&(?=#?\w+;)/gu;
  public static readonly escapeMark: string = "\\";
  public static readonly bracketEntity: string = "&#91;";
  public static readonly closingBracketEntity: string = "&#93;";
  public static readonly exclamationMark: string = "!";
  public static readonly escapedExclamationMark: string = "\\!";
  public static readonly linkStart: string = "[";
  public static readonly linkEnd: string = "]";
  public static readonly addressStart: string = "(";
  // Two codes Unicode keeps for use inside a program, so no text holds them.
  public static readonly markedLinkStart: string = "\uFDD0";
  public static readonly markedLinkEnd: string = "\uFDD1";
  // The start of a line Markdown would read as a heading, a quote, a list item, a rule, a heading's underline or a table's second line.
  public static readonly lineStartPattern: RegExp = /^([ \t]*)(#{1,6}(?=\s|$)|>|[-+*](?=\s|$)|[-:|](?=[-:| \t]*$)|=(?==*[ \t]*$))/gmu;
  public static readonly escapedLineStart: string = "$1\\$2";
  public static readonly headingEndPattern: RegExp = /(\s)(#+)$/u;
  public static readonly emptyLinesPattern: RegExp = /^(?:[ \t]*\n)+|\s+$/gu;
  public static readonly numberedLinePattern: RegExp = /^([ \t]*\d{1,9})([.)])(?=\s|$)/gmu;

  public static formatLink(label: string, address: string): string {
    return `[${label}](${MarkdownSelectionResources.formatAddress(address)})`;
  }

  public static formatMath(source: string): string {
    return `$${source.trim()}$`;
  }

  public static formatBracketedMath(source: string): string {
    return `\\(${MarkdownSelectionResources.closableMath(source)}\\)`;
  }

  public static formatDisplayMath(source: string): string {
    const math = MarkdownSelectionResources.closableMath(source);
    return math.includes("$") ? `\\[${math}\\]` : `$$${math}$$`;
  }

  public static toOneLine(math: string): string {
    return math.replace(MarkdownSelectionResources.mathLinePattern, t => t.startsWith(MarkdownSelectionResources.escapeMark) ? t
      : t === MarkdownSelectionResources.lineBreak ? MarkdownSelectionResources.space : String.empty);
  }

  public static formatImage(label: string, address: string): string {
    return `![${label}](${MarkdownSelectionResources.formatAddress(address)})`;
  }

  public static formatNumberMarker(number: number): string {
    return `${number}. `;
  }

  public static formatRow(cells: readonly string[]): string {
    return `| ${cells.join(" | ")} |`;
  }

  public static formatAlignment(alignment: string): string {
    switch (alignment) {
      case "left":
        return ":---";
      case "center":
        return ":---:";
      case "right":
        return "---:";
      default:
        return "---";
    }
  }

  // A backslash and a space are a space in a formula, and without the space the backslash would take the closing mark's first sign.
  private static closableMath(source: string): string {
    const math = source.trim();
    return math.endsWith(MarkdownSelectionResources.escapeMark) ? math + MarkdownSelectionResources.space : math;
  }

  private static formatAddress(address: string): string {
    return MarkdownSelectionResources.bracketedAddressPattern.test(address) ? `<${address}>` : address;
  }
}
