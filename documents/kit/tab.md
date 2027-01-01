# Tab

**Scope:** The kit's tab: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

Shape `pill`: 2rem minimum high; up to 16rem wide; 1.5rem pill; 0.125rem side inset; 0.25rem padding on both sides of the pill, half of what the pill is taller than an icon, so the icon stands as far from the pill's start as from its top; 1.5rem action slot reaching 0.25rem into the end padding, so the close glyph stands as far from the end as the icon does from the start, and the 1.25rem close pad's hover square as far from the end as from the top and bottom; small radius. Content under a dock's tabs starts on the icons' edge, `content-padding-inline`.

A tab may lead with more than its icon, in this order, each 0.375rem, `tab-part-gap`, before the next part, where the icon keeps its 0.25rem:
- a marker: a glyph, 0.875rem, `tab-image`, or a filled dot, 0.5rem, `tab-dot`;
- then one of: the leading spinner, in the icon's 1rem box and 0.25rem before the label as the icon is, so the label stays in place, its ring 0.75rem, `tab-spinner`, with a 0.09375rem stroke, `tab-spinner-stroke`; a status glyph, 0.875rem; an image, 0.875rem square, rounded 0.1875rem, `tab-image-radius`, fitted whole, with its glyph, 0.875rem, in its place until it loads; or the icon.

An underlined tab carries a 0.125rem line, `tab-underline`, inside the pill's bottom edge.

## Text role

Panel.

## Surface and behavior

Selected/hover fill; selected text or opaque tab text; the icon never shrinks and a long label truncates, keeping its full title as its accessible name, which a view badge's description joins, and in a tooltip below the tab shown only while truncated; accessible close target fits the action slot.
A preview tab's title is italic, and a screen reader reads "Preview" after its name, beside the text of a tooltip the app gives the tab.
While working, a spinner at the icon size stands in the action slot and the tab is busy; while waiting for the person, a raised hand (`pan_tool`) at the same place and size stands there instead, in the tab's text color, the tab is not busy, and the accessible name ends with "waiting for your answer".
Either way, the close button takes the slot on hover and keyboard focus; a tab that can't close keeps its spinner or hand there.
The close button shows on the selected tab and on hover and keyboard focus; a tab with `closeShown` shows it at rest too, as a browser's tabs do, while a spinner, raised hand, work dot, a note's dot or a marker in the slot still takes its place until hover or focus.
A tab is as wide as its content; one its app makes wider, as a browser's tabs that share their row, fills that width, with its text at the start and the close button at the end.
In a full row its title gives way first, and the tab gets no narrower than its icon, second button, badge and close button need, so none of them reaches the next tab; the app lets the row scroll from there.
The title stands on one line with the spaces inside it kept, and a line break in it shows as a space.
A working tab may instead show its spinner in the leading place, where it stands in for the image, status glyph or icon, and keep its close button at the end, as a tab not working does; the hand still wins.
A tab may show a work dot (`workDot`) in place of both: a 0.5rem dot centred in the icon's 1rem box, pulsing in `--nol-status-ok` with `--nol-motion-pulse` while working and still in `--nol-warning` while waiting, where the spinner would stand, first or in the action slot, and the close button takes the action slot's dot on hover and keyboard focus as it does the spinner; the busy mark and the accessible name stay as they are, the dot is still under reduced motion, and under forced colors it takes the tab's text color.
A tab may have a note (`note`), a text that says what it has for the person that can wait: it shows the same dot, with `workDot` or without, in `--nol-accent`, still, or pulsing while the tab works, and the accessible name ends with the text; a tab that works stays busy.
Waiting for the person comes before the note, in the look and in the name, and the note comes before the plain working look.
A tab may be dimmed (`dimmed`), with the reason, such as "asleep": its icon, image or status glyph and its title are drawn at 60 %, and the reason joins the accessible name right after the title; its marker, badge, dot or spinner and close button aren't dimmed, nor is the field while the title is edited.
Its icon, image glyph or neutral status glyph is dimmed from the text's color, not from the softer icon color, so it keeps 3:1.
Under forced colors a dimmed tab's icon and title take `GrayText` at full strength, and the selected tab stays as it is.
A tab may have a second button (`button`), such as one that silences its page, before the badge and the close button, always shown and with the close button's size, target, hover square, color and forced-color look.
It takes its room from the end of the title's box, and the title's start stays in place when it comes and goes.
The title ends as far before it as it otherwise does before the close button: 0.25rem, `space-1`, before its slot, and a little less before its target at a small text size, where the target is larger than the slot.
Its target never reaches over the close button's, so a press never goes to the other one: without a badge the two targets adjoin, and a badge stands between them.
In a tab too narrow for a title it reaches 0.25rem into the gap after the icon or image, so the two and the close button still fit side by side, none over another's target.
A tab that can show the button sets `buttonRoom`, which keeps the room for it while it is away: the tab gets no narrower than it is with the button, so its width, its badge, its close button and the next tab stay in place when the button comes and goes, also with a title of one letter or in a full row.
Without `buttonRoom` a tab whose title is too short for the button grows when it comes, and so does one in a full row, while a tab with a longer title and room for it keeps its width.
A tab that never shows one stays as narrow as its parts.
Its label is its name and its tooltip below it, and what it says about the tab joins the accessible name after the badge's description.
A press reports to the app and neither activates, renames nor closes the tab, nor moves the focus; a middle click closes the tab, as anywhere on it.
It is out of the Tab order as the close button is, so the app offers the same command on the keyboard, such as in the tab's context menu or as a control outside the tab list, as Delete stands for the close button.
It isn't shown while the title is edited, so the field keeps its whole box.
The image shows once it has loaded; its glyph, or `public` when the app gives an image without one, stands in its place while there is no image, while it loads, after it fails, and in forced colors, in the icon color.
A status glyph is in its tone's status color, `--nol-status-ok` or `--nol-status-failed`, or the tab's text color, and its description joins the accessible name after the title.
The marker is in its tone's color, `--nol-accent` by default, or `--nol-icon-color`, `--nol-warning` or `--nol-error`, with its own tooltip below it, whose text joins the accessible name after the status's description; the underline is `--nol-accent`, and its description joins the name after the marker's, before the badge's.
A marker may instead stand in the action slot, centred where the close glyph is, such as the filled dot for unsaved changes; the close button takes its place on hover and keyboard focus, as it does the spinner's, the tab keeps its width, and the close button's name and tooltip say the marker's text first, as "Unsaved changes. Close notes.md"; a tab that can't close keeps the marker there, with its own tooltip, and a spinner or a raised hand in the slot wins over it.
Under forced colors the marker and the status glyph take the tab's text color, and the underline is `Highlight`, or `HighlightText` on the selected tab.
A working tab's spinner, first or in the action slot, draws its arc in `Highlight` on a 1px `GrayText` ring, or both in `HighlightText` on the selected tab, so neither matches the fill and the spinner still reads as turning.
Under forced colors the selected tab is filled in `Highlight` with `HighlightText` text, a hovered one has a 1px dashed `Highlight` line inside its edge, and keyboard focus is a 2px `Highlight` outline 2px outside the fill, on any tab, so a `Canvas` gap parts it from the selected tab's fill; with the default shape the fill and the hover line reach over the tab's 0.125rem side inset, so the label keeps that room from the fill's edges, and the tab keeps its size and its label's place.
In editing mode the label becomes the kit's text field, named "Tab title", laid on the label's own box with no padding or border, so its text starts where the label's text started and the tab's icon, badge and close button keep their size; a 1px `--nol-accent` outline, 2px `Highlight` under forced colors, lies outside that box.
While it is edited, the tab is as wide as the typed text needs, an input method's unfinished text included: the field is at least a quarter of `tab-max-width`, 4rem, so a short or emptied title leaves room to type, and the tab grows with the text up to `tab-max-width`, past which the text scrolls in the field.
In a row its tabs fill, the edited tab keeps that width and the others give way; in a row that scrolls, it stays in view as it grows.
Once the new title is kept in a row with room, the tab has the width it was typed at, except that a title shorter than the field's smallest width gives up the room the field added.
In a full row all the tabs share the room again, in one move.
No tooltip shows the old title meanwhile.
The field starts with the title, focused and selected; Enter or leaving the field reports the trimmed text, possibly empty, and Escape cancels, once per editing; the focus moving into a kit menu opened on the field, such as its context menu, is not leaving it, so the field has the focus back when that menu closes, and the text is reported once the focus goes from the menu anywhere else. The field's keys and clicks never activate or close the tab.
The app leaves the mode, which restores the label and, when the field had the focus, gives it back to the tab.
