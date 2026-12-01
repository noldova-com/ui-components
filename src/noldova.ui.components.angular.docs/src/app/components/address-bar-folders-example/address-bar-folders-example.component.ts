/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, type WritableSignal, computed, signal, viewChild } from "@angular/core";
import { AddressBarComponent, AddressBarLeadDirective, AddressSegment, IconButtonComponent, MenuComponent, MenuItemComponent, MenuTriggerDirective } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-address-bar-folders-example",
  imports: [AddressBarComponent, AddressBarLeadDirective, IconButtonComponent, MenuComponent, MenuItemComponent, MenuTriggerDirective],
  templateUrl: "./address-bar-folders-example.component.html",
  styleUrl: "./address-bar-folders-example.component.css",
  host: { "(document:keydown)": "shortcut($event)" }
})
export class AddressBarFoldersExampleComponent {
  private static readonly folders: readonly string[] = ["/srv", "/srv/files", "/srv/logs", "/srv/files/docs", "/srv/files/photos", "/srv/files/music",
    "/srv/files/docs/reports", "/srv/files/docs/letters"];

  private readonly bar: Signal<AddressBarComponent> = viewChild.required(AddressBarComponent);

  protected readonly places: readonly string[] = ["/srv", "/srv/files", "/srv/logs"];
  protected readonly path: WritableSignal<string> = signal("/srv/files/docs/reports");
  protected readonly history: WritableSignal<readonly string[]> = signal(["/srv/files/docs/reports", "/srv/files/photos", "/srv/logs"]);
  protected readonly suggestions: WritableSignal<readonly string[]> = signal([]);
  protected readonly error: WritableSignal<string | null> = signal(null);
  protected readonly browsed: WritableSignal<number> = signal(0);
  protected readonly lastEdit: WritableSignal<string> = signal("none yet");
  protected readonly segments: Signal<readonly AddressSegment[]> = computed(() => {
    const names = this.path().split("/").filter(t => t.length > 0);
    return names.map((name, index) => new AddressSegment(name, `/${names.slice(0, index + 1).join("/")}`, index === 0 ? "dns" : null));
  });
  protected readonly childrenOf = (path: string): Promise<readonly AddressSegment[]> =>
    Promise.resolve(AddressBarFoldersExampleComponent.folders.filter(t => t.slice(0, t.lastIndexOf("/")) === path).map(t => new AddressSegment(t.slice(t.lastIndexOf("/") + 1), t)));

  protected go(path: string): void {
    const folder = path.replace(/\/+$/u, "");
    if (!AddressBarFoldersExampleComponent.folders.includes(folder)) {
      this.error.set(`Can't find ${path}. Check the path and try again.`);
      return;
    }
    this.error.set(null);
    this.path.set(folder);
    this.history.set([folder, ...this.history().filter(t => t !== folder)]);
  }

  protected suggest(text: string): void {
    this.error.set(null);
    this.suggestions.set(AddressBarFoldersExampleComponent.folders.filter(t => t.startsWith(text) && t.lastIndexOf("/") === text.lastIndexOf("/")));
  }

  // Ctrl+L or Alt+D, or Cmd+L on macOS, edits the path, as in a file manager; the bar leaves window-wide keys to the app.
  protected shortcut(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    if (!((event.ctrlKey || event.metaKey) && key === "l" || event.altKey && key === "d"))
      return;
    event.preventDefault();
    this.bar().edit();
  }

  protected forget(path: string): void {
    this.history.set(this.history().filter(t => t !== path));
  }
}
