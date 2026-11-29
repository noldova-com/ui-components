/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { InputSignal, ModelSignal, OutputEmitterRef, Signal } from "@angular/core";
import type { CodeBlockComponent, IconButtonComponent, MessageComponent } from "@noldova/ui.components.angular";

/**
 * Writes text, and an image where the window supports it, to the system
 * clipboard for the kit's controls that copy, such as a
 * {@link CodeBlockComponent}. The window provides it through the main
 * process's clipboard; a test provides a double.
 */
export declare abstract class ClipboardWriter {
  /**
   * Replaces the clipboard's content with text.
   *
   * @param text The text to write, exactly as given.
   * @returns Whether the clipboard took the text.
   *
   * @example
   * ```ts
   * import { ClipboardWriter } from "@noldova/ui.components.angular/code-block";
   *
   * export class RecordingClipboard extends ClipboardWriter {
   *   public readonly texts: string[] = [];
   *
   *   public writeTextAsync(text: string): Promise<boolean> {
   *     this.texts.push(text);
   *     return Promise.resolve(true);
   *   }
   * }
   * ```
   */
  public abstract writeTextAsync(text: string): Promise<boolean>;

  /**
   * Replaces the clipboard's content with an image. A writer that can't copy
   * images, such as one in a window whose host has no image clipboard, keeps
   * this default, which resolves false without touching the clipboard.
   *
   * @param _bytes The bytes of an image file, such as a PNG or JPEG file.
   * @returns Whether the clipboard took the image: false when it refused the
   * image or the writer doesn't support images.
   *
   * @example
   * ```ts
   * import { ClipboardWriter } from "@noldova/ui.components.angular/code-block";
   *
   * export async function copyPictureAsync(clipboard: ClipboardWriter, picture: Blob): Promise<boolean> {
   *   return clipboard.writeImageAsync(new Uint8Array(await picture.arrayBuffer()));
   * }
   * ```
   */
  public writeImageAsync(_bytes: Uint8Array): Promise<boolean>;
}

/**
 * What became of a shell code block's latest Run, which an app gives a
 * {@link MessageComponent}, a `MarkdownViewComponent` from `@noldova/ui.components.angular/markdown` or a
 * {@link CodeBlockComponent} for the block; the kit only shows it.
 */
export declare enum ShellRunState {
  /**
   * Not run, or nothing to show: Run is today's button, named Run and the
   * language, as Run bash command.
   */
  Idle = "Idle",

  /**
   * The Run's commands are running: Run has the busy look of an
   * {@link IconButtonComponent}, the spinner centered in place of its glyph
   * at the same size, yet still takes presses, which reach the app, and is
   * named as Run bash command (running).
   */
  Running = "Running",

  /**
   * The Run's commands ended: Run has today's look, named as Run bash
   * command again.
   */
  Ended = "Ended"
}

/**
 * A website's block of code, `nol-site-code-block`: the
 * {@link CodeBlockComponent} of the main entry and the code-block entry, with
 * the same inputs, output, look and behavior, but for its toolbar's tooltips,
 * which import the tooltip's engine, and the Angular CDK's dialog, overlay and
 * portal it brings, once the block renders, so a website's start that shows
 * the block holds none of them. A pointer on a button, or the keyboard's focus
 * on it, before the engine arrives gets its tooltip once the engine does.
 *
 * @example
 * ```ts
 * import { Component } from "@angular/core";
 * import { SiteCodeBlockComponent } from "@noldova/ui.components.angular/site/code-block";
 *
 * @Component({
 *   selector: "nol-site-install-step",
 *   imports: [SiteCodeBlockComponent],
 *   template: "<nol-site-code-block language=\"bash\" code=\"npm install --save-exact @noldova/ui.components.angular\" />"
 * })
 * export class SiteInstallStepComponent {
 * }
 * ```
 */
export declare class SiteCodeBlockComponent {
  /**
   * Creates the block, which Angular does for each `nol-site-code-block` element.
   *
   * @example
   * ```ts
   * import { Component } from "@angular/core";
   * import { SiteCodeBlockComponent } from "@noldova/ui.components.angular/site/code-block";
   *
   * @Component({
   *   selector: "nol-site-config-example",
   *   imports: [SiteCodeBlockComponent],
   *   template: "<nol-site-code-block language=\"JSON\" [code]=\"example\" [wrapped]=\"true\" />"
   * })
   * export class SiteConfigExampleComponent {
   *   protected readonly example: string = "{ \"desktop.theme\": \"noldova.default\" }";
   * }
   * ```
   */
  public constructor();

  /**
   * The code the block shows and copies, with its own line breaks.
   */
  public readonly code: InputSignal<string>;

  /**
   * The language named at the start of the header, such as `TypeScript`, or
   * null for none, which is the default.
   */
  public readonly language: InputSignal<string | null>;

  /**
   * Whether long lines wrap, which the Word wrap button toggles; false, so
   * code keeps its own shape, until it is pressed or bound.
   */
  public readonly wrapped: ModelSignal<boolean>;

  /**
   * The height in rem past which the code scrolls inside the block, below
   * its header, or null, the default, for a block as tall as its code.
   */
  public readonly maxHeight: InputSignal<number | null>;

  /**
   * Whether the code is still arriving, as a reply streams in; false when
   * not bound. While true, a block that scrolls inside itself keeps its
   * newest line in view, until the reader scrolls up inside it, by any
   * amount, and again once they scroll down to within 16px of its end. When
   * it turns false the block stays where it is, and its colored tokens settle
   * into spans, so a finished block adds nothing to the cost of later changes
   * to the page; bind it to every block that streams, since one never marked
   * streaming builds its last line's spans again at each change.
   */
  public readonly streaming: InputSignal<boolean>;

  /**
   * Whether the block offers Run when its language is a shell: bash, sh,
   * shell, zsh, powershell, pwsh or cmd, in any case; false when not bound,
   * and then the block has no Run. Run is an icon button like Copy, just
   * before it, named Run and the language, as Run bash command. The kit
   * shows no feedback and announces nothing when it is chosen.
   */
  public readonly runnable: InputSignal<boolean>;

  /**
   * What became of the block's latest Run, which Run shows as
   * {@link ShellRunState} says, for a block on its own; a block inside a
   * {@link MessageComponent} or a `MarkdownViewComponent` from `@noldova/ui.components.angular/markdown` shows the state
   * they give for its index instead. Idle when not bound.
   */
  public readonly runState: InputSignal<ShellRunState>;

  /**
   * Emits the block's code, language and index when a person chooses Run, by
   * click or by keyboard, whatever its state; the kit never runs it.
   */
  public readonly run: OutputEmitterRef<ShellRun>;

  /**
   * The block's index among its message's code blocks, as
   * {@link ShellRun.block} says, from once it shows; -1 before it shows
   * inside a message or a Markdown view, and 0 on its own.
   */
  public readonly block: Signal<number>;
}

/**
 * The shell code block a person chose to run, from a {@link CodeBlockComponent}
 * or a {@link MessageComponent} that offers Run: its code and the language its
 * fence or block named. The kit never runs it; the app decides what running
 * means, such as sending the code to a terminal.
 */
export declare class ShellRun {
  /**
   * The block's code, exactly as it shows, with its own line breaks.
   */
  public readonly code: string;

  /**
   * The shell the block was tagged with, as written, such as `bash` or
   * `PowerShell`: one of bash, sh, shell, zsh, powershell, pwsh or cmd,
   * matched in any case.
   */
  public readonly language: string;

  /**
   * The block's index among its message's code blocks, from 0 in reading
   * order, counting the fenced blocks of its texts, nested ones included, and
   * its code blocks alike; among a Markdown view's own outside
   * a message, and 0 for a {@link CodeBlockComponent} on its own. A reply that
   * streams only adds blocks after the others, so a block keeps its index
   * while it streams and after, and an app can key what it keeps for a block,
   * such as a Run's output, by it.
   */
  public readonly block: number;

  /**
   * Creates the run, which the kit does when a person chooses Run.
   *
   * @param code The block's code.
   * @param language The shell the block was tagged with.
   * @param block The block's index, 0 when left out.
   * @throws ArgumentException when the language is blank.
   * @throws ArgumentOutOfRangeException when the block isn't a whole number
   * from 0.
   * @example
   * ```ts
   * import { Component, type WritableSignal, signal } from "@angular/core";
   * import { CodeBlockComponent, type ShellRun } from "@noldova/ui.components.angular";
   *
   * @Component({
   *   selector: "nol-setup-step",
   *   imports: [CodeBlockComponent],
   *   template: "<nol-code-block language=\"bash\" code=\"npm ci\" [runnable]=\"true\" (run)=\"lastRun.set($event)\" />"
   * })
   * export class SetupStepComponent {
   *   protected readonly lastRun: WritableSignal<ShellRun | null> = signal(null);
   * }
   * ```
   */
  public constructor(code: string, language: string, block?: number);
}
