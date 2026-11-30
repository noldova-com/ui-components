# Site repository

**Scope:** The kit's website section beside a card of a product's source repository: its default geometry, the text roles it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

A website imports the section from the site entry, `@noldova/ui.components.angular/site`, or from its own, `@noldova/ui.components.angular/site/repository`, as a lazy page does, and loads `styles/site.css` after the kit's own styles, as for the [hero, sections, cards and closing](site-parts.md), whose type scale and spacing it shares; the widths below are the section's own, as theirs are.

## Default geometry

The section keeps to the shell, `--nol-site-section-space` above and below, its copy and its card in two equal columns 6.875rem apart, centred on each other, or in one column when two of at least 23rem don't fit; below 68.75em the columns are 3.4375rem apart.
The copy holds the optional line above, the title 1em under it, the text 0.83em of the title's size under the title, at most 26.25rem wide, and the optional text link 0.875rem under that, at least the pointer target high, its icon 0.4375rem after its label.
The card is turned a degree against the clock.
Its bar is 1.0625rem inside at the top and bottom and 1.375rem at the sides, the repository's name at its start and the optional badge at its end, 0.4375rem inside its pill.
Under the bar the body is 2.25rem inside, with the optional mark 2.75rem high in its file's proportions, the heading 1.4375rem under it and over the facts, which are 0.8125rem apart, each icon 0.5625rem before its text.
Below 47.5em the section is 4.375rem above and below, the gutter 1.25rem, the card straight and 2.4375rem under the copy, and the body min(1.8125rem, 6vw) inside.

## Text roles

The line above: as `.nol-site-eyebrow`.
The title: `--nol-site-title-size` at the emphasis weight, balanced, in `setting-title`.
The text: `--nol-site-text` on a 1.7 line in `text-muted`.
The text link: `--nol-site-text-small` at the emphasis weight in `accent`, in `text` under the pointer.
The name: the monospace font at `--nol-site-text-small` in `text`; the badge at that size too, its pill's line in `input-border`.
The heading: 1.8125rem on a 1.2 line, spaced −0.0625rem, at the emphasis weight, balanced, in `setting-title`.
The facts: `--nol-site-text-small` in `text`, their icons 1rem in `accent`.

## Surface and behavior

A region named by its title, a level-2 heading with the id the site gives; the card's heading is a level-3 one, and a line break in either starts a new line.
The card is on `--nol-site-surface` with a 1px `border` line, a 0.875rem radius and the widget shadow, and a 1px `border` line under its bar.
The mark is decorative; with a `markDark` too, dark mode draws that one in its place, as the closing's does.
The facts are a list of `SiteFact`s, each icon hidden from assistive tech, and take no room when there are none.
The text link is a `SiteAction`, its icon hidden too; its focus ring is 2px of `accent`, 5px out, and in forced colors the pointer draws a dashed `Highlight` line round it and focus a solid one.
