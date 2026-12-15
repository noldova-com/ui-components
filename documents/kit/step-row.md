# Step row

**Scope:** The kit's step row: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

At least 1.5rem high. The icon, the label and the excerpt 0.5rem apart, the arrow 0.25rem after them, and what stands after the arrow 0.75rem from it.
The body's start lines up with the label's. Rows in a list stand 0.25rem apart, inset 0.75rem, which the list's owner gives.

## Text role

Panel, muted; the words in the text color while the pointer is over them.

## Surface and behavior

A plain row for an agent's step or a message, with no surface of its own: its icon, label and excerpt on one line, the arrow right after them, then what its owner marks with `nolStepRowEnd`.
As the line narrows, the excerpt gives way first, then the label, each cut with an ellipsis. Where 3rem of the label and what stands after the arrow don't fit beside each other, the latter moves to a line of its own under the label.
The words and the arrow are one button, which exposes its expanded state and controls the body. Enter, Space and a click toggle it.
An open row shows its whole label, wrapped, with its line breaks, hides its excerpt, and shows its content below. The arrow follows the label's first line, so it stays in place unless an excerpt stood before it.
A row whose owner says it has no more than its label and excerpt has no arrow and is no button while they fit on the line. It gets its arrow once they are cut or hold a line break, and is checked again as its width changes, also while it is open: once its words fit, it closes and has no arrow. Keyboard focus stays on the row through that change.
With `live`, a green dot, 0.375rem, stands centered 0.75rem before the row's start, so on the start of a list with that inset; its owner names the state for screen readers.
