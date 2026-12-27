# Markdown document, editor and compare

**Scope:** The kit's Markdown document, its editor and its compare: their default geometry, the text roles they use, and their surface and behavior.

The themes, the tokens and the rules every control shares are in [KIT.md](../KIT.md), whose [Controls](../KIT.md#controls) section says how this specification reads.

The three come from `@noldova/ui.components.angular/markdown`, with the [Markdown view](markdown-view.md) that draws their preview: `MarkdownDocumentComponent`, `nol-markdown-document`, `MarkdownEditorComponent`, `nol-markdown-editor`, and `MarkdownCompareComponent`, `nol-markdown-compare`.

## Default geometry

The document is the kit's [code block](code-block.md), wrapped, at its geometry: it fills its container's width, and its view, the code or the preview, grows with its text up to the maximum lines of code its owner gives, 15 by default, then scrolls inside.
That cap is the lines at the code role's size and line height, with the code's 0.875rem padding above and below, so it follows those tokens.
The preview takes the code's 0.875rem padding on every side and caps at the same height, so switching views keeps the box's height.
A document in a taller box, as each side of a compare is, grows its view to fill it.

The editor is the document's box with a field in place of the code: at least 9rem high, up to the maximum lines, its height draggable, with the code's padding and no border of its own.
Under the box come the field message, when there is one, then a row of Save, Cancel and the keys' hint at its end, each 0.5rem apart.

The compare sets two documents side by side, 0.75rem apart, each under its title with 0.25rem between them; both are as tall as the taller, up to their maximum lines.
The titles share a row, each at its foot, so a title that wraps moves both documents down alike and their headers stay in line; a long word in a title wraps.
Where two columns of 16rem don't fit, the second stacks 0.75rem under the first.

## Text role

The source and the field in the code role; the preview in the message role, as the [Markdown view](markdown-view.md) draws it; the header's view name in the label role, muted; a compare's titles in the label role, muted, at the emphasis weight; the keys' hint in the label role, muted.

## Surface and behavior

One view shows at a time.
The header names it, Markdown or Preview, and its toolbar, named Markdown actions, holds Copy, on the document only, then one icon button that switches the view: an eye named Show preview in the code, and a code glyph named Show code in the preview, each its own tooltip; it has no pressed state.
The code, the default, shows the source as written and colors its Markdown once the app's code highlighting has loaded the grammar; the preview draws it with math off.
Copy writes the source as written in either view, and shows Copied as the code block's Copy does.

A document's owner may give an earlier text: the words of the text that differ from it are marked on the added background, in the code as they are and in the preview where the drawn text shows them: the source's words and signs are matched to the drawn text's in order, so a word the text repeats marks the place that changed, a word inside a longer one marks nothing, and a link's address the preview doesn't show is passed over; texts that share less than half their words' characters, or of which one is longer than 10,000 characters, mark nothing.
Past their common start and end, the two differing middles are counted in tokens: each word, each sign and each run of spaces or line breaks is one, so 1,000 words with a space after each are 2,000.
The two counts, each plus one, multiplied, may not pass 4,000,000, about 2,000 tokens on each side; above that the texts mark nothing either, in the code or in the preview, however few of their words changed.
Each variable the owner names is marked, as `{name}`: in the source in the variable code color, with no background, and in the preview on the selected background in the strong text color.
The document's description names the changed passages for a screen reader, the first 20 of them, without changing the copied source.
Marks are CSS highlights, so they change nothing in the text, and every Angular root on a page shares them; they are found again whenever the view draws again, as when the grammar or the parser loads.
In forced colors they take the system's mark colors; a browser without the CSS Highlight API shows none.

Each view is a tab stop, a group named with the document's label and Markdown or Preview, with the accent focus outline inset, so a long text scrolls from the keyboard and its end is reached past its links.
A link in the preview emits the document's, the editor's or the compare's link activation with its address, and is never followed.

The editor's field is named with the editor's label and Markdown, and keeps its text, caret and selection while the preview shows the draft.
Save, Ctrl+Enter or Cmd+Enter save the text in either view, unless it lacks one of the variables the owner requires: then Save is disabled, the field is invalid, and the field message, which describes it, says which, as This text needs {folder} and {teammate}.
An error the owner gives shows in that message's place.
Cancel and Escape cancel; asking before a changed text is thrown away is the owner's.
A held save key saves once; neither key acts while an input method composes text, or on a key press a part inside already handled.
The hint names the save keys as the owner binds them, Ctrl+Enter by default, then Escape.
The editor's box takes the accent border while focus is inside it, or the system's highlight in forced colors.
While the text lacks a required variable, or the owner gives an error, the box takes the error border instead, kept with a ring of the error color while focus is inside it; in forced colors it is dashed in the text color, with the system's highlight outline while focused.
