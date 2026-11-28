import { Controller } from "@hotwired/stimulus";

// Keeps a page guide collapsed once someone has closed it, per browser.
export default class extends Controller {
  static values = { storageKey: String };

  connect() {
    if (this.#read() === "closed") this.element.open = false;
  }

  remember() {
    this.#write(this.element.open ? "open" : "closed");
  }

  #read() {
    try {
      return window.localStorage.getItem(this.storageKeyValue);
    } catch {
      return null;
    }
  }

  #write(value) {
    try {
      window.localStorage.setItem(this.storageKeyValue, value);
    } catch {
      // Storage can be unavailable (private mode); the guide just reopens next time.
    }
  }
}
