/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, type WritableSignal, computed, signal } from "@angular/core";
import { AddressBarComponent, AddressSegment } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-address-bar-folders-example",
  imports: [AddressBarComponent],
  templateUrl: "./address-bar-folders-example.component.html",
  styleUrl: "./address-bar-folders-example.component.css"
})
export class AddressBarFoldersExampleComponent {
  private static readonly folders: readonly string[] = ["/srv", "/srv/files", "/srv/logs", "/srv/files/docs", "/srv/files/photos", "/srv/files/music",
    "/srv/files/docs/reports", "/srv/files/docs/letters"];

  protected readonly path: WritableSignal<string> = signal("/srv/files/docs/reports");
  protected readonly history: WritableSignal<readonly string[]> = signal(["/srv/files/docs/reports", "/srv/files/photos", "/srv/logs"]);
  protected readonly suggestions: WritableSignal<readonly string[]> = signal([]);
  protected readonly error: WritableSignal<string | null> = signal(null);
  protected readonly browsed: WritableSignal<number> = signal(0);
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

  protected forget(path: string): void {
    this.history.set(this.history().filter(t => t !== path));
  }
}
