# Tool call

**Scope:** The kit's tool call: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

Fills its container's width; a closed call 1.5rem high, `--nol-row-height`, with its border; its header growing while the call is open to show its whole title, wrapped, with the twistie, the kind's icon, the target, the state and Cancel kept on its first line, where they sit on a closed call; its toggle 0.25rem from the start and Cancel 0.75rem from the end, as Copy is in a code block; body padded 0.5rem 0.75rem 0.75rem, its parts 0.5rem apart; output padded 0.5rem by 0.75rem, at most 20 lines high once all its lines show; nested calls inside the body, so inset by its padding and border, down to depth 3, and deeper ones lined up with their parent; medium radius; 1px border and body divider.

## Text role

Panel; the status, the times and the section labels in the label role, muted; the target in the code font at the label size; input and output in the code body role.

## Surface and behavior

The kit's tool-call card for an agent's message, which places it at the message body's width.
A header row: a toggle named by the title and its note, which exposes its expanded state, controls the body region and is described by the state; the kind's icon; the title, then the short note the owner may give, such as "waiting for your answer", after a ` · ` separator, the separator and the note in `text-muted` at the title's size, or `GrayText` under forced colors; the title and its note on one line cut with an ellipsis while cut, with a tooltip of both above the toggle by default, beside the header row or none as the owner asks, and while the call is open, whole and wrapped, keeping its line breaks, with no tooltip; the target, a link-colored button of its own named Open and the target, cut in the middle so the start of the text gives way and its last segment stays, with the full target as its tooltip while cut; then at the end the status icon with the status text, or while running the kit's spinner alone, its word left for screen readers, then the time taken, "Depth N" past depth 3, and "N nested calls" while collapsed, each after a divider; and Cancel while a call that can be cancelled runs, its tooltip the word the owner binds, Cancel by default or Stop for a call that stops, and its name that word and the title.
The owner can give calls shown titles by id, which the card and its nested cards take, each call only its own id's: the title shows its call's shown title in place of the call's own and is measured as the title, and a call with none shows its own; the toggle's name is what the title and its note show, while the title's tooltip, which reads the call's own title and its note, Cancel's name, the nested calls' group name and the end's announcement keep the call's own title.
The header fits any panel at least `--nol-dock-min-size` wide, never scrolling it sideways. As the panel narrows, the target gives way first, then the title down to 3rem; then the time taken, Depth and the nested count, then the status text, then the kind's icon; then the title below 3rem, still cut with an ellipsis. The twistie, the status icon or spinner and Cancel always stay. Each step is decided from the width the parts need unfolded, so a resize crosses it once; a folded part stays in the state the toggle is described by.
Opening a call leaves every header part where it was: the open title takes the width it had on its one closed line, also once the kind's icon has folded, and the nested count keeps its space, hidden, so the target, the state and Cancel stay in place while it wraps.
A nested call is indented while its header, and the header of every call open under it, keep the room they need fully folded; past that it stops indenting and shows "Depth N", as a call nested deeper than three levels does, and so do the calls under it.
The theme's spacing is measured with the parts, except that a folded row whose short title isn't cut can stay folded with room to spare after the spacing shrinks, until the panel's width changes; it never overflows.
Controls the owner projects with `nolToolCallAction`, such as an icon button that opens the call elsewhere, stand after the target, 0.75rem before the state, and never fold; the header counts them and their gaps as it gives way, so the title keeps its 3rem.
Status shows by a symbol and text, with the added color for Done and the error color for Failed, never by color alone; Denied, for a call the person refused to allow, has a symbol of its own, muted like Cancelled, so it reads apart from both Failed and Cancelled. Waiting for your answer, for a call that asked the person a question, has a symbol of its own beside Waiting for permission, and is muted like it.
The owner can ask for the compact state with `compact`, for a list of calls in a narrow panel, which nested cards take too.
Its state glyph, or the kit's spinner while running, takes the kind's icon's place at the title's start, in the added color for Done, the error color for Failed and `text-muted` otherwise, in the system text color under forced colors, and never folds; its tooltip names the state with the call's error, such as "Failed, exit 1", which also describes the toggle.
The status text goes, and the time taken is short plain text with tabular digits and no divider, such as "4.9s", "19s", "2m 05s" or "1h 02m".
While running, the time taken counts up each second from one clock the kit shares among every running card, in plain text that is never announced; once the call ends it shows the time it took, in the app's locale.
With `stateAfterTitle`, which nested cards take too, a card says how its call stands after its title, after a ` · ` separator and in the title's color, as in "Check the links · Failed (exit code 1)", and nothing once it is done.
An error of one line and at most 40 characters stands in brackets there and alone gives the card nothing to open; any other error stands in the body.
The header's end shows no status, time, Depth or nested count; the toggle's description still names the state, Depth and the count. A title too long for its row is cut before the state is, and an open one wraps with the state after it.
`plain` and `quiet` go before `stateAfterTitle`, and it goes before `compact`.
A failed call opens by default, with its error first.
A card asks its owner for output it doesn't hold when it first shows open and when the person opens it.
The body shows the input, as fields or as its code alone, in the output's box and colored in its language as a code block colors code, with no code block's header, so Copy input copies it; then the output, then the nested calls.
An open call with nothing to show yet keeps its body hidden.
A call whose owner says it has no output, with no input, error or nested calls, has nothing to show but its title. While its whole title fits, it draws no twistie, its title starting where a twistie-drawing call's title starts, and its header is a plain label described by the state that doesn't toggle, exposes no expanded state and asks for no output; Show more can still move focus to it. Once its title is cut, it draws its twistie and toggles, and opened, its header shows the whole title, wrapped, with nothing in its body; it switches as its width changes.
Output shows its first 10 lines, then a Show all N lines button, which moves focus to the output without scrolling, so a feed row that keeps its place doesn't move; it then scrolls inside the card, a named region in the Tab order, following its end while the call runs until the person scrolls up inside it, by any amount, and again once they scroll down to within 16px of its end, and Up, Down, Page Up and Page Down stay inside it.
Output that is only a start, `hasMoreOutput`, shows its first lines with one button, Show full output, in place of Show all.
It shows all of the start, moves the focus there as Show all does, or to the toggle when the output can't take it, and asks the owner for the rest.
While the rest loads, the output may grow in parts and keeps the reader's place, and the button's row stays empty; once nothing has come for a second, the spinner stands there alone, named Loading full output for screen readers only, until the rest has loaded or failed.
Once the output is whole, the row goes.
A rest that failed says "The full output couldn't load.", with Retry, under what the card has.
The button, the empty or loading row and the failed row are equally high, so the card keeps its height from one to the next.
Copy input and Copy output copy the full text, with the kit's Copy feedback; while the card holds only a start, the button is named Copy this part and copies that.
A call with an output language, such as `json`, colors its output as a code block colors code in that language, by the app's code highlighting; a language the highlighter doesn't know, or an app without code highlighting, leaves it plain.
A call whose output is numbered, `isOutputNumbered`, as a file read prints its lines (spaces, the number, then a tab, `→`, `:` or `|`), keeps each line's number prefix plain and colors the rest of the line as if the prefix weren't there; the shown text, and what Copy output copies, stay as they were.
Without a language, output that carries ANSI SGR escapes shows in their colors and styles, read by `TerminalOutputReader`: the text without its escapes, on the code background, as the input and any other output, in the terminal's foreground, its runs in the kit's terminal palette lifted to 4.5:1 against that background, and in forced colors in the system's colors; other escape sequences and control characters are dropped from the shown text. Running output that grows from what it showed is read only for what it adds.
Either way the output keeps its box, its line limit, Show all, following its end and its keys; output with neither shows as before.
An output still loading, of which the card holds nothing yet, leaves its row empty, and shows a small spinner alone there after a second, named Loading output for screen readers; one that failed says "The output couldn't load.", with Retry.
Retry pressed while it has the focus moves the focus to the card's toggle before the button goes; when the output's loading then ends, the focus moves to Retry again if it failed again, or to the output if it scrolls, and stays on the toggle otherwise, unless the person has moved it meanwhile; a change to the call before its loading starts moves it no further.
The first 20 nested calls show, then Show N more, which moves focus to the first call it shows.
The end of a call the card saw running is announced once, politely, as "Title: Done"; Escape passes out of the card, unless a tooltip of the card shows, which it hides first.
A call whose `showsState` is false, such as a written note among calls, shows no state: no status, spinner, time taken, Depth or nested count, on a card, in `compact` and in `plain`; with `compact` it keeps its kind's icon.
Its toggle has no description, a running one shows no dot, and its end isn't announced. Its target, its actions and Cancel stay, and an error it has stands in its body.

## Quiet

With `quiet`, a call and its nested calls are rows without a frame, for a list of many calls in a panel, placed one under the other with no gap.
A row is 2rem high: the title and its note, cut with an ellipsis, then the time taken as `compact` shows it, then an end column as wide as an icon button's target, so the times of all rows end at one line.
A row that opens always keeps the arrow's place right after the title, so nothing in it moves under the pointer. The arrow shows there only while the pointer is over the row, the toggle has the keyboard focus or the call is open. A row that can't open has neither the arrow nor its place.
The end column holds Cancel while a call that can be cancelled runs, and nothing while another one runs; no spinner shows. Every other state shows its sign there, at Cancel's size: `check_circle` in `status-ok` for Worked, `error` in `status-failed` for Failed, `do_not_disturb_on` for Stopped, `block` for Denied and the card's own symbol for the waiting ones, muted. Its tooltip names the state with the call's error, and the toggle's name is the title, that state and the time. Pressing the sign opens or closes the call as its row does.
The target and the owner's actions stand between the time and the end column.
One surface in the hover color stands behind a row under the pointer or with the keyboard focus, and behind an open call's row and body together. It is 0.0625rem shorter than they are at the top and the bottom, so those of two neighbours are 0.125rem apart. A row the person closed with the mouse has none once the pointer has left it.
An owner tints the surface, such as for a row it points to, with `--nol-tool-call-tint`, which lies over the surface's color, so an open call is marked as one piece. It is a registered color, so an animation of it fades to the background the row has at that moment. Under forced colors `--nol-tool-call-outline`, an `outline` value, surrounds the same shape in place of the lines below. Nested calls take neither.
An open call's title wraps, its time and its end column staying on the first line. Its body has no divider; the input and the output have no box and start under the title, 0.75rem apart. A command's input is labeled Command and its copy button Copy command. The copy buttons stand under the end column.
The input shows up to `inputLines` lines and the output up to `outputLines`, with no Show all button. Past that each scrolls by itself, so a long command never pushes the output away, is a region in the Tab order and keeps the arrow and page keys. The labels and the copy buttons stay in view, and a copy takes the whole text. An ended call's start opens at its first line, and Show full output stands under it. Any other open output starts at its end, also when the call has ended, and follows it, also as the panel's width changes, until the person scrolls up. A terminal's colors keep 4.5:1 on the surface.
Escape in an open call closes it and moves the focus to its toggle, which it scrolls into view; in a nested one, only that one.
Under forced colors a line surrounds an open call as a whole, and a dashed one the row under the pointer.
`plain` goes before `quiet`, and `quiet` before `compact`.

## Plain

With `plain`, a call and its nested calls are [step rows](step-row.md) instead of cards: the kind's icon, the title and its note, and the arrow right after them.
Only Failed, Denied and Stopped, for a cancelled call, show their symbol and text after the arrow, in the same colors as on the card; an error of one line and at most 40 characters, such as an exit code, stands after the state, and any other error in the body. Such a short error alone gives the row nothing to open.
Where the state stands on a line of its own, a long one wraps. Every other state, Queued and the two waiting states too, is named for screen readers only.
A running call shows the row's green dot; an open call that shows a running nested call leaves the dot to it, unless that call's `showsState` is false and it shows no running call that has one, and with `dots` false no call shows one.
A stopped call is announced as Stopped too. The time taken isn't shown. Depth and the nested count aren't shown either, but the toggle's description names them after the state, which it always names.
The target, the owner's actions and Cancel stand after the state, Cancel at the far end.
Input and output are filled surfaces in the code color, medium radius, no border, 0.5rem by 0.75rem inside, whose start lines up with the title's, under their labels. Each is at most `outputLines` lines high, 10 by default, the input `inputLines` where an owner sets it, wrapped lines counted, at any code size; past that it scrolls in place, is a named region in the Tab order, and keeps the arrow and page keys. There is no Show all button.
With `smallCode`, both are one step smaller, 11/12 of the code size with a line height of 1.45, and as many lines high; without it they have the code size.
The output opens at its start; a running call's, or a failed one's that is whole, opens at its end and follows it until the person scrolls up. Show full output stands under an output that is only a start. Copy output copies the whole text.
Nested calls line up with the title of the call they are in, and deeper ones stay in that line.
Under forced colors each surface has a line around it.
