# Section header

**Scope:** The kit's section header: its default geometry, the text role it uses, its uppercase and quiet looks, its surface and behavior, its optional icon, its collapsible form, its detail and its actions.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

1.5rem, `--nol-row-height`, high for one line: the label's line with equal space above and below it, the same however many lines the label wraps to; text inset 0.5rem (the space-2 step), where a top-level row's icon starts in a tree without branches; `--nol-section-header-space-above` above every header that is not the first element in its container, 0.75rem (the space-3 step) by default; a view sets that token on its own element, such as 0.25rem in a chat list, for the headers inside it.
`--nol-row-gap`, 0.125rem, below it, so its first row stands as far from it as the rows stand from each other; none below a collapsed header or the last element in its container.
A list that gives its rows a gap of its own leaves it out after a header.

## Text role

Label, at the emphasis weight, in `text-strong`; a collapsible one's caret in `icon-color`.

## Uppercase

A header the owner marks uppercase reads as a group heading over rows whose own text is in the same case, such as an Explorer's Pinned, Projects and Chats.

- Its label is in capitals at `--nol-text-small`, 0.75rem and never under 12px, at the emphasis weight, in `text` rather than `text-strong`, with `--nol-letter-spacing-caps`, 0.05em, between its letters.
- Its icon keeps its glyph, size, color and place, and its caret its glyph, size, color and place, and its height and insets are a header's without it.
- The capitals are only its look: the label's text, and what a screen reader reads, are as the owner gives them.
- Under forced colors the label takes the system's text color, at the same size, case and spacing.
- Without it, the header is as above.

## Quiet

A header the owner marks quiet reads quieter than the rows under it, such as a docs menu's group labels over its page links.

- It stands on `window`: its label is in `text-faint`, the dimmest gray that keeps 4.5:1 on `window` and not on `panel` or a fill, at `--nol-text-message`, 0.8125rem, at the emphasis weight.
- A collapsible quiet header's label is in `text-muted` while the pointer is over it, so it keeps 4.5:1 on the hover fill.
- Its icon keeps its glyph, size, color and place, and its caret its glyph, size and place in the label's color, and its height and insets are a header's without it.
- With uppercase, only the color changes: the capitals keep `--nol-text-small`, as [KIT.md](../KIT.md) sets for text in capitals, and their spacing.
- Under forced colors the label takes the system's text color, at the same size.
- Without it, the header is as above.

## Surface and behavior

No fill and no line.
Groups are separated by space, never by lines: at the default `--nol-section-header-space-above`, the space above a header is more than twice the space below it, so the label belongs to its own rows; a view that sets it smaller, such as a chat list's 0.25rem, keeps its groups closer and gives that up.
A list keeps its headers and their rows as siblings in one container, and removes rather than hides an element before its first header.
A heading of level 3 unless the owner gives another; a long label wraps.

## Icon

An optional icon before the label, such as a chat icon above a list of chats.

- It is a Material Symbols glyph at the `icon` size in `icon-color`, starting 0.5rem from the header's edge, where a top-level row's icon starts in a tree without branches, and the label starts 0.5rem after it, where that row's label starts.
- It is centered on the label's first line, and a wrapped label's lines all start where the first one does; the header's height is what it is without an icon.
- In a right-to-left layout the icon starts 0.5rem from the header's right edge and the label follows it, mirrored as that tree row is.
- It is hidden from screen readers, so the label alone names the heading.
- Under forced colors the icon and the label take the system's text color, at the same size and place.
- Without an icon, the header is as above, with its label 0.5rem from its edge.

## Collapsible

A header the owner makes collapsible lets the person fold its group from the title, where a [group header](group-header.md) puts a twistie before the title and actions after it.

- While it is open, the gap under it belongs to its button: a click there folds the group.
- The heading holds one button, the whole header, with the icon and the label where they are in a header that isn't collapsible, and the same height.
- A caret follows the label 0.25rem after it, a Material Symbols glyph at the `section-header-caret` size, 0.875rem, in the header's text color, centered on the label's first line and hidden from screen readers; it always shows.
- The caret points down while the group is open and turns a quarter to the end while it is closed: right, or left in a right-to-left layout.
- No fill and no line at rest; the tree row's hover fill on the whole header while the pointer is over it, with the small radius, and under forced colors the tree row's dashed Highlight outline inside its edge.
- The button exposes whether the group is open and, when the owner names it, the region it controls; a click, Enter or Space flips it.
- The owner holds the open state, keeps it if it should last, and shows or removes the rows.
- The owner can put the caret before the label instead, as a side panel's sections read: the caret starts 0.5rem from the header's edge, and the icon, or the label, 0.25rem after it; it points and turns as above.

## Detail

Text the owner marks `nolSectionHeaderDetail` that always shows, such as a group's count, its remotes' names or a host's state.

- It follows the heading at the header's end, before any actions: its text ends 0.5rem from the end, where an action's glyph ends, or 0.25rem before the first action.
- It is in `--nol-text-small` at the normal weight in `text-muted`, on one line, centered on the label's first line, and never in capitals, even under an uppercase header.
- It is outside the heading and its button, as actions are, so the heading is named by its label alone, and a press on it doesn't fold the group.
- The header's height, insets, label, icon and caret are a header's without it, and a long label wraps before it.
- A count, a detail of digits, signs and separators alone, such as 120, 1,204 or +12 −3, shows whole or not at all, since a cut one reads as another number; a screen reader reads it whole either way.
- Any other detail too long for the room left shrinks and ends with an ellipsis, while the label keeps at least its longest word on a line. It shows while about four of its letters and a whole ellipsis fit, or all of a shorter one, and is hidden whole below that, as a count is.
- While a detail is hidden, the header's tooltip gives it under the label, on hover and, for a collapsible header, on keyboard focus, and it is the description of the heading, or of a collapsible header's button.
- When the detail has no room left and the actions still don't fit, the label is cut too and ends with an ellipsis, so the actions stay whole inside the header; its accessible name stays whole.
- Without it, the header is as above.

## Actions

Actions the owner marks `nolSectionHeaderAction`, such as an icon button that adds a row to the group.

- They follow the heading at the header's end, 0.25rem apart, the last 0.25rem from the end, centered on the label's first line.
- They are outside the heading and its button: the heading role, its level and a collapsible header's button move to an element holding the icon, the label and the caret, so the heading is named by its label alone, and each action is its own Tab stop, named by its own label.
- They show while the pointer is over the header or the focus is inside it, and keep their place, hidden, otherwise, so the label and the caret never move; under forced colors, and where the pointer can't hover, they always show.
- The owner can show them at rest, for an action people should find without hovering, such as a side panel's add button: in the same place and spacing.
- A press on an action doesn't fold the group.
- The header's height, insets, label, icon and caret are a header's without actions, and a long label wraps before them.
- Without actions, the header is as above, its elements and roles included.
