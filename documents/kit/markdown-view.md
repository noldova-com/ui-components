# Markdown view

**Scope:** The kit's Markdown view: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

Fills its container's width and never widens it; automatic height; no padding, border or radius of its own; 0.5rem between its blocks, and between the blocks of a quote; a heading among the view's own blocks, unless it is the first, sits 0.75rem further from the block before it, and one in a quote or a list item keeps the usual gap.
A list is indented 1.5rem, with 0.25rem between its items and 0.5rem above each block after an item's first; a task item's mark, 1rem, sits in the marker space 0.25rem before the text and centred on its first line.
A quote has a 3px start border, its text's color at 40%, so it shows on every surface, and 0.75rem between it and the text; a rule is a 1px line across the view, in the text color at 25%, so it shows on every surface too.
A table is as wide as its columns, never wider than the view, scrolling sideways inside itself past it; its cells have 0.25rem by 0.5rem padding and a 1px line in a rule's color around and between them, each drawn once.
A file link's badge, 1rem, sits 0.25rem before the link's text and centred on its first line.
An image the app draws sits in an inline block no wider than the block it sits in, whose children are no wider than the inline block.
Display math takes a line of its own, scrolling sideways when wider than the view, with 0.5rem above and below it inside a paragraph.
A code block is the kit's [code block](code-block.md) at its own geometry, with no maximum height of the view's own, so it grows with its code; in a [message](message.md) it takes the message's 32rem.

## Text role

Message, at the message line height, 1.5, in the text color; long words break anywhere rather than widen the view, except in a table's cells.
Headings at the text's size with a 1.25 line height, and headings, bold text and table headers at the emphasis weight in `text-strong`, which in a quote or a link keep the quote's or the link's color; quotes muted; code blocks in the code block's role, and inline code in the [inline code](inline-code.md)'s.

## Surface and behavior

The kit's `nol-markdown-view`, from `@noldova/ui.components.angular/markdown`, which draws the Markdown of its `text` as the [message](message.md) draws its text blocks, with no surface of its own.
It draws Markdown once the app adds `provideMarkdown()` from the same entry point, which loads `markdown-it` on first use, or starts to load it as the app starts with `provideMarkdown({ preload: true })`.
While the parser loads, the text shows plain, keeping its line breaks, without the marks that are sure to be some: those of bold text, of code in a line and of headings.
All else stays as written, such as a path like `src/**/*.ts`, a table, and everything from the first fence on.
Without `provideMarkdown()`, and after a load that failed, it shows as written, marks included; a parser that fails to load is reported to the app's error handler and tried again when the text changes, with no new try for 10 seconds.
The text is parsed as CommonMark with tables, strikethrough, autolinks, task lists and math, and drawn from its tokens as elements, never as HTML: raw HTML stays text, and a single line break starts a new line as a hard break does.
Headings, paragraphs, quotes, bulleted and numbered lists, a numbered list keeping its start, horizontal rules, emphasis, bold, strikethrough and inline code are drawn as their elements; a table's header and body cells keep the alignment its delimiter row gives, and start-aligned otherwise, at the top of their row.
A list item that starts with `[ ]` or `[x]` is a task item, read-only, with the [plan](plan.md)'s marks in the muted text color (`CanvasText` under forced colors): a filled check circle when done and a dashed circle when not, named Done or Not done.
Code, indented or fenced, is a [code block](code-block.md) with the fence's first word as its language, colored as the code block colors it; with `shellRuns` on, a block tagged as a shell offers [Run](code-block.md#surface-and-behavior), which goes to `shellRun` with the block's index among the view's code blocks, from 0 in reading order, and the view takes each block's state from `shellRunStates` and draws the app's `ng-template nolShellRunOutput` under each block whose index `shellRunOutputs` holds, as a message does; Run stays hidden while the view streams, and never shows on a block whose fence never closed. A view inside a message counts, and takes its states and outputs from, the message's blocks.
Only http, https and mailto addresses, and those with a scheme the app names in `linkSchemes`, a `MarkdownLinkSchemes`, become links, in the link color (`LinkText` under forced colors), underlined 0.15em below the text; with `fileLinks` on, a link to a file's path, or to a `file:` URL with no host or `localhost`, is a file link that starts with the [file badge](file-badge.md), or the folder mark when `folderLinks` holds its path, and never wraps away from its text. Any other link shows its text plain.
The view never follows a link: a click, a middle click or Enter, with Ctrl or Cmd too, cancels the browser's default and goes to `linkActivate` with the address and to `linkOpen` with how it was opened, and a file link goes to `fileActivate` with its path instead; a right-click, or the menu key, on a link goes to `linkMenu`, whose default the app cancels when it shows its own menu, and a file link in the text asks for none; a reference's chip, or a link in its card, goes to `linkMenu` with `isReference` set, a file's too.
`filePathsChange` gives the paths of the file links it shows, each once and in reading order, whenever that list changes.
With a `references` reader, a link the reader knows shows as the [link reference chip](link-reference.md), and a link it turns out not to know is a plain link again.
Each `@name` of its `mentions`, outside code, is marked in the `mention` color at the emphasis weight, at half opacity when the candidate is unavailable, and a link to `mention:<id>` shows its text in that look when a candidate has the id, and plain otherwise; with `mentionNames` off, only those links are marked.
An image shows its alt text, or the content of the app's `ng-template nolMessageImage`, given `{ src, alt, title }`, in its place; a view with no template of its own uses the template of the message or view it sits in, and the kit never fetches an image's address.
Unless `math` is off, math between `\(` and `\)` or `$` and `$` is drawn in its line, and between `\[` and `\]` or `$$` and `$$` on a line of its own, by KaTeX in the text color, loaded on the first formula, or as soon as a formula opens while the text streams; a formula KaTeX can't read, and any formula before KaTeX has loaded, shows its source as written.
While `streaming` is on, the text reveals a little at a time, every frame, or at most once per `revealBurst` milliseconds when it is above 0, its default, and every frame once it ends, holding back an unfinished end of up to 300 characters, such as an emphasis, code or link not yet closed, a line that is only a block's marker, a table's header until its delimiter row and a code fence's opening line; under reduced motion it shows as it arrives.
A view drawn while it streams shows the text it already has at once, unless `entering` is on, when it reveals that text from nothing; a view that has already drawn text never reveals from nothing, and text replaced rather than grown shows whole; with `paced` on, text still revealing when the stream ends goes on at the streaming pace.
With `gradual` on, a long finished text is drawn a piece at a time: the first piece, more than a screen of usual text, at once, and one more below it every frame until the whole text shows, so the page keeps answering; what is selected stays selected and the scroll position stays.
The next piece is up to twice as large while a frame takes less than 50 milliseconds, and never smaller, so the whole text shows soon.
A piece ends where a block ends, so a code block, a list or a table never shows in part; a single block larger than a piece is drawn whole, in a frame of its own, however long that takes.
Text that replaces another starts over with its own first piece, text that only grows keeps what shows, and a streaming text shows as without `gradual`.
A view with `gradual` on takes its width from what holds it and never from its text, so it needs a holder that has a width of its own.
With `fromEnd` on as well, for a view whose end is what the reader sees first, the last blocks show at once and each frame adds one more piece above them; it is read when a text starts, so a change halfway leaves that text as it began.
Meanwhile a virtual list keeps what is in view in place, any other holder has to keep the scroll position itself, and a code block that can be run counts the ones above it that aren't drawn yet.
While a selection reaches into a view that is revealing, it shows all that has arrived at once, so the selection draws and copies only text the reader sees.
Plain text copied from a selection has one blank line after each paragraph and heading, as from most web pages, and a text of one paragraph is copied without one.
Nesting deeper than 24 elements, 8 lists or 8 quotes is drawn at the deepest level, and text past 200,000 characters, from the line break before it, shows plain.
A text with 500 or more characters in a row without a space, such as a picture written into it as a `data:` address, is drawn without kerning, since a browser can need minutes to lay out a long run in which every pair of letters kerns; the text itself stays as it is, to copy and to find.
`MarkdownLightText`, from the same entry point, draws a finished text for a row that passes by in a fast scroll: plain elements at the size and place the view gives them, for an element with the class `nol-markdown-view`, without the colors of code, and with links that do nothing when clicked.
It draws nothing, so the app shows the view itself, for a text with an image, math, a file link, a reference, shell code that can be run or code that shows a run's output (`shellRunOutputs`), before the parser has loaded, and for code before the page has shown its first code block, whose letter spacing it takes.
Its code blocks hold only the lines that `codeHeight`, their greatest height in rem, can show; for a [message](message.md)'s text an app gives 32, the height a message sets for its own view.
A heading is a paragraph with the heading role and its level, from 1 to 6; a task item's mark is an image named Done or Not done; every other element keeps its own role, and the view itself adds none and takes no focus, while its links and its code blocks' actions do.
