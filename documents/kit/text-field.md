# Text field

**Scope:** The kit's text field, on one line (`input`) or several (`textarea`): its default geometry, the text role it uses, and its surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

## Default geometry

1.5rem, `--nol-row-height`, minimum high; preferred width 12.5rem; 0.375rem side padding; small radius.
On several lines: the same, with 0.375rem padding on every side, as many lines high as its `rows`, and resized only up and down.
No margin of its own: its reset to none weighs nothing, so a rule that places it from outside holds whatever order the page loaded the stylesheets in.

## Text role

Panel.
While the field holds 500 or more characters in a row without a space, as the [Markdown view](markdown-view.md) counts them, a field on several lines draws its text without kerning, since the browser would measure such a run again for each line at every letter typed.
The kerning comes back once no run of 250 is left, so a run that grows and shrinks around 500 moves no line; the caret and the selection stay on their text either way.

## Surface and behavior

Input tokens; the owner labels it; focus border; an invalid entry (`aria-invalid`) takes the error border, focused or not, with a second line of the same width and color right inside it while focused, which moves nothing, and under forced colors a dashed `CanvasText` border twice as wide, its text where a valid field's is, beside the focus outline when focused; a disabled field's border and text are `GrayText` under forced colors; the owner puts its validation text in a field message below it, never inside the input.

## A button inside the field

A one-line field can hold one icon button inside it, at its end, such as a folder field's Choose folder button: `nol-text-field-box` holds the `input[nol-text-field]` and then the `button[nol-icon-button]`.
The box takes the field's preferred width, and the input fills it with its own border, colors and every look above.
The button's target sits inside the input's border at its end, centered on its line and just far enough from the border that its hover fill is as far from the field's end as from its top, and the input's text stops the field padding before that target.
Under forced colors the invalid cue's wider border leaves the button where it is and shrinks its fill by the border's extra width on each side, and the text runs that much further toward it, so the fill keeps its gaps to the border and to the text.
The button comes after the input by keyboard; while it has keyboard focus, the field shows its focus border, or its focus outline under forced colors, and an invalid field keeps its error border.
The owner names the button and disables it along with the input, so the two dim alike, and are both `GrayText` under forced colors.
In a right-to-left layout the button is at the left.

## Muted text at the field's end

A one-line field can hold muted text inside it at its end instead of a button, such as a name field's `Shown as "Work · Agent"`: `nol-text-field-box` holds the `input[nol-text-field]` and then an element marked `nolTextFieldEnd`.
The text is muted, in the panel role like the field's own, centered on its line, and ends the field padding before the input's border; the input's text stops the `space-2` step (0.5rem by default) before it, its end padding growing by the text's measured width.
The text never takes the typed text's room below 4rem: past that it is cut with an ellipsis, and since it takes no pointer, no tooltip shows the rest; a sighted person sees only the cut text, so an owner whose end text can grow long keeps the full text visible elsewhere, such as in a field message below the field.
The owner gives the text an id and names it in the input's `aria-describedby`, so it is read as the field's description; the text takes no pointer, so a click on it reaches the input.
Under forced colors an invalid field's wider border takes from its padding, so the text and the typed text's end stay where they are; a disabled field's text dims with it, and is `GrayText` under forced colors.
In a right-to-left layout the text is at the left.

## A glyph at the field's start

A one-line field can show a decorative glyph inside it at its start, such as a search field's `search`: `nol-text-field-box` takes the glyph's Material Symbols name as its `icon`, and holds the `input[nol-text-field]`, and may hold a button or end text after it as above.
The glyph is 1rem, in `icon-color`, centred on the field's line, and starts the field padding inside the input's border; the input's text starts the `space-2` step (0.5rem by default) after it.
Without a button or end text, the text runs to the field padding at the field's end, with no room kept for a button.
The field keeps its height, border, focus look and width; a null or empty `icon` shows no glyph, and the text starts where a plain field's does.
With end text, the glyph's room counts too, so the typed text still keeps its 4rem and the end text is cut sooner.
The glyph is hidden from assistive technology, so the input keeps the name its owner gives it, and it takes no pointer, so a click on it reaches the input.
Under forced colors an invalid field's wider border takes from its padding, so the glyph and the start of the text stay where they are; a disabled field's glyph dims with it, and is `GrayText` under forced colors.
In a right-to-left layout the glyph is at the right.

## The quiet look

A one-line field in a site's header, such as a docs site's search, takes the quiet look with `quiet`: no visible border and the theme's `window` fill instead of the input's, with the search glyph at its start from `nol-text-field-box` with `search` as its `icon`, as above.
Its placeholder takes the theme's muted text color, which keeps 4.5:1 on the window fill where the input's placeholder color does not.
The border keeps its width, transparent, so the field's height, its text and the glyph stay where a plain field's are.
Focus shows the accent border, an invalid entry the error border and a disabled field dims, as on a plain field.
Under forced colors it is the plain field: its `FieldText` border, the `Highlight` focus outline and the invalid and disabled cues above.

## The large size

A one-line field that leads a site's page, such as a docs site's search box, takes the large size with `large`: at least `--nol-site-field-height`, 3rem, high, with `--nol-site-field-padding`, the `space-4` step (1rem by default), at each side, the site radius, `--nol-site-radius`, 0.75rem, and its text at `--nol-site-text` on the `--nol-site-line` line, from the site parts' properties in `styles/site.css`, which `styles/kit.css` imports.
Its border, colors, focus, invalid and disabled looks are the field's own, and it takes the quiet look as well.
In `nol-text-field-box` the large field's glyph, button and end text keep the rules above with its height and padding: the glyph starts 1rem inside the border, the button's hover fill is as far from the field's end as from its top, and the end text is at the field's text size.
On several lines it takes the same padding on every side.
