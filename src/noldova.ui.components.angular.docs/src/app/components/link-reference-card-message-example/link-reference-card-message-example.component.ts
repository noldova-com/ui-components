/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { LinkOpenEvent, LinkReference, LinkReferenceAuthor, LinkReferenceCardComponent, LinkReferenceColor, LinkReferenceDiff, LinkReferenceImage,
  LinkReferenceState } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-link-reference-card-message-example",
  imports: [LinkReferenceCardComponent],
  templateUrl: "./link-reference-card-message-example.component.html",
  styleUrl: "./link-reference-card-message-example.component.css"
})
export class LinkReferenceCardMessageExampleComponent {
  private static readonly icon: LinkReferenceImage = new LinkReferenceImage("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Ccircle cx='8' cy='8' r='6'/%3E%3C/svg%3E");

  protected readonly open: LinkReferenceState = new LinkReferenceState("Open", new LinkReferenceColor("#1A7F37", "color-mix(in srgb, #1A7F37 14%, transparent)"),
    new LinkReferenceColor("#3FB950", "color-mix(in srgb, #3FB950 18%, transparent)"));
  protected readonly streaming: LinkReference = new LinkReference("example/app#12", "Pull request", LinkReferenceCardMessageExampleComponent.icon, {
    state: this.open, title: "Keep a reply's links readable while it streams", location: "example/app #12", author: new LinkReferenceAuthor("Ada"),
    diff: new LinkReferenceDiff(48, 12, 3), comments: 4, itemHref: "https://code.example/app/pull/12", locationHref: "https://code.example/app",
    commentsHref: "https://code.example/app/pull/12#comments"
  });
  protected readonly opened: WritableSignal<string> = signal("No link opened yet");

  protected show(event: LinkOpenEvent): void {
    this.opened.set(`Opened ${event.url}`);
  }
}
