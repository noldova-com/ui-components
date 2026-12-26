# Jump to latest

**Scope:** The kit's jump to latest: its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

A circle the button's height across, 1.5rem, with the 1rem glyph centered in it, in a target at least the icon button's; 0.75rem above the list's bottom edge and centered along it; for a feed whose latest end is its start, 0.75rem below the list's top edge instead.
An owner that binds the list's `jumpGap`, a CSS length, gives that distance instead, a negative one past the edge; without it, `--nol-virtual-list-jump-gap` set on the list does the same.

## Text role

Accessible name Jump to latest; a down-arrow glyph, or an up-arrow glyph for a feed whose latest end is its start.

## Surface and behavior

Raised fill and a 1px border in the hover boxes' see-through border color on the circle, with the menus' shadow, `--nol-shadow-large`, and the hover fill in the raised fill's place under the pointer; shows while a feed that follows its latest end has stopped following, in the Tab order after the feed, and hides once it follows again, passing its focus, if it had it, to the feed without scrolling; choosing it scrolls to that end and follows again; it fades in and out in 150ms, without the fade when reduced motion is preferred.
