# Site questions

**Scope:** The kit's website section of questions that open to their answers: its default geometry, the text roles it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

A website imports the section from the site entry, `@noldova/ui.components.angular/site`, or from its own, `@noldova/ui.components.angular/site/questions`, as a lazy page does, and loads `styles/site.css` after the kit's own styles, as for the [hero, sections, cards and closing](site-parts.md), whose type scale and spacing it shares; the widths below are the section's own, as theirs are.

## Default geometry

The section keeps to the shell, `--nol-site-section-space` above and below, its head and its list in two columns 1.875rem apart, the list in the right half, from the content's middle to its end.
The head holds the optional line above, the title 1em under it, the optional copy 0.83em of the title's size under the title, and the optional text link 1em under that, at least the pointer target high, its icon 0.4375rem after its label.
Each question is a row at least 4.4375rem high, 1rem inside at the top and bottom and inset at the sides by min(1.5rem, the gutter); the rows reach past the content's edges by that inset, so a question's text lines up with the content, and the chevron ends 0.5rem nearer the edge than the text.
An open question's answer is under it at the same inset, 1rem over its end and 0.9375rem over the next question.
Below 47.5em the section is 4.375rem above and below, the gutter 1.25rem, and the list goes 2.4375rem under the head, at the content's full width and the inset past each side.

## Text roles

The line above: as `.nol-site-eyebrow`.
The title: `--nol-site-title-size` at the emphasis weight, balanced, in `setting-title`.
The copy: `--nol-site-text-large` on a 1.7 line in `text-muted`.
The text link: as the [repository section's](site-repository.md).
The question: `--nol-site-text` on a 1.5 line at the emphasis weight in `text`, its chevron in `text-muted`.
The answer: `--nol-site-text` on a 1.8 line in `text`, its links in `accent`, underlined.

## Surface and behavior

A region named by its title, a level-2 heading with the id the site gives; a line break in the title starts a new line.
Each `nol-site-question` is a disclosure, closed at first; opening a question of a list closes the one of that list that was open, in every supported browser, and a question outside a list opens on its own.
The question is its `question` text, or, for a site that needs markup in it, an element projected with the `nolSiteQuestionText` attribute; the answer, a block, is everything else the site projects, paragraphs and lists included.
The chevron is decorative and turns over as the question opens, in 225ms, or at once when the system asks for less motion.
Under the pointer the row's background is `text` at 8%, and its focus ring is 2px of `accent` inside its edge; in forced colors the pointer draws a dashed `Highlight` line inside it and focus a solid one.
The text link is a `SiteAction`, as the repository section's is.
