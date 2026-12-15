# Split text button

**Scope:** The kit's split text button: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

A [split button](split-button.md) that names its action in words, such as "Queue" or "Stop and send", for a place where a filled button such as Send stands.
Both halves share one filled shape at the standard button height, 1.625rem, its two outer ends rounded to half that height and the halves joined square with no gap.
The main half is as wide as its label on one line, with 0.75rem before it and 0.5rem after it. The arrow's half is 1.875rem wide and as high as the shape, its glyph, the split button's, centered in what a 0.25rem trailing inset leaves.
The divider at the arrow's start is one border width wide and 1rem high, centered. Right to left, all of it mirrors.

## Text role

The label has the label role, as a button's has, and is the main half's accessible name. The arrow has its own accessible name.

## Surface and behavior

- It has the filled icon button's colors, `button` with `button-text`. The divider is the text color at 32% opacity.
- Each half is a native button in the tab order.
- Hovering or pressing a half fills only that half with `button-hover`, and so does the open menu for the arrow's.
- The focused half has an `accent` ring around it, two border widths thick and two border widths away.
- The main half has a tooltip only when the owner gives one, since its label is in sight. The arrow's tooltip is its name. The owner sets the side both show on, above by default, and how the menu lines up with the arrow it opens below, at its start by default.
- Unavailable, both halves are: the shape is `widget-border` with `text-muted`, both halves are aria-disabled and stay focusable, neither does anything, and an open menu closes.
- Under forced colors the shape has a `ButtonText` border, `GrayText` while unavailable, the divider is as strong as the text, a hovered half shows a dashed `Highlight` line, the open arrow is `Highlight` with `HighlightText`, and the focus ring is `Highlight`.

## Busy

- With `busy`, the main half shows the kit's spinner centered in place of its label, and the split text button keeps its size to the pixel.
- The whole control ignores clicks, middle clicks, Enter and Space, and the arrow's up and down arrows, so it emits nothing and the menu stays shut; once it is no longer busy it looks and acts as before.
