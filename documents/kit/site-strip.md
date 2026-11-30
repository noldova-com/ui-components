# Site strip

**Scope:** The kit's website strip of names, such as the tools a product works with: its default geometry, the text roles it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

A website imports the strip from the site entry, `@noldova/ui.components.angular/site`, or from its own, `@noldova/ui.components.angular/site/strip`, as a lazy page does, and loads `styles/site.css` after the kit's own styles, as for the [hero, sections, cards and closing](site-parts.md), whose type scale and spacing it shares; the widths below are the strip's own, as theirs are.

## Default geometry

The strip keeps to the shell, `--nol-site-section-space` under its top, everything centred: the title, the names 1.5625rem under it in a row that wraps, 3.75rem apart and 1.25rem between rows, and the optional note 1.5rem under them, at the strip's end.
A name's mark is 0.6rem before it: a mask 1.5rem square; an image `SiteMark` at its `size`, 1.5rem unless it gives one, as wide as its file's proportions make it; or what the site projects, at its own size.
A name too long for the strip's width wraps within it, beside its mark.
Below 47.5em the strip is 4.375rem under its top, the gutter 1.25rem, and the names 1.5rem apart each way.

## Text roles

The title and the note: `--nol-site-text-small` in `text-muted`, the title balanced.
The names: 1.4375rem, `--nol-site-text-large` below 47.5em, at the emphasis weight, spaced −0.0375rem, in `text`.

## Surface and behavior

A region named by its title, a level-2 heading with the id the site gives; the names are a list, each `nol-site-strip-item` an item.
A mark is decorative, hidden from assistive tech or with empty alt text, and comes one of three ways: `mask`, a file drawn in the name's color, so one file serves both modes; `mark`, a `SiteMark` of a light and a dark file with their width and height, the light one shown unless the site marks the dark mode on the root with `data-nol-theme-mode`, or marks none and the system is dark; or what the site projects into the item, such as an inline SVG.
The note takes no room when there is none.
