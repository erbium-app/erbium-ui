import { isFileTransfer } from "./core";
import type { DropzoneOrigin } from "./core";

/** Where a dropzone receives files from. */
type DropzoneTarget = "self" | "page";

interface ZoneDragState extends Record<string, unknown> {
  /** A file drag is on the page and this dropzone would receive it. */
  dragging: boolean;
  /** The drag is over this dropzone's own element. */
  over: boolean;
}

interface Zone {
  element: HTMLElement;
  target: DropzoneTarget;
  isDisabled: () => boolean;
  /** Receives files the router resolved to this zone. */
  receive: (
    files: File[],
    folders: ReadonlySet<File>,
    origin: DropzoneOrigin,
    event: Event
  ) => void;
  update: (state: ZoneDragState) => void;
  /** Raised when the zone mounts or the user interacts inside it. */
  rank: number;
  state: ZoneDragState;
}

/** Where files at a point go: `zone` receives them, `hit` is the dropzone under the pointer. */
interface Resolution {
  zone: Zone | null;
  hit: Zone | null;
}

const IDLE: ZoneDragState = { dragging: false, over: false };

// A drag may pause without events. Browsers repeat `dragover` every 350ms ±200ms while the
// pointer rests, so silence longer than that means the drag left or was cancelled.
const SILENCE_MS = 1000;

// Some browsers report a null `relatedTarget` while moving between elements. Wait for the next
// `dragover` before treating it as leaving the page.
const LEAVE_MS = 400;

let ranks = 0;

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.closest("input, textarea, select, [contenteditable='true']") !==
      null);

/** The files of a drop, with the folders among them. Read during the event only. */
const readTransfer = (data: DataTransfer) => {
  const files: File[] = [];
  const folders = new Set<File>();

  for (const item of data.items ?? []) {
    const file = item.kind === "file" ? item.getAsFile() : null;

    if (file) {
      files.push(file);

      if (item.webkitGetAsEntry?.()?.isDirectory === true) {
        folders.add(file);
      }
    }
  }

  return { files: files.length > 0 ? files : [...data.files], folders };
};

/** Whether a drag event happened at or past the edge of the window. */
const isAtEdge = (event: DragEvent, view: Window) =>
  Math.min(event.clientX, event.clientY) <= 0 ||
  event.clientX >= view.innerWidth ||
  event.clientY >= view.innerHeight;

class DropRouter {
  readonly #document: Document;
  readonly #zones = new Map<HTMLElement, Zone>();
  readonly #controller = new AbortController();
  /** A drag started in this document: content, not files from outside. */
  #internal = false;
  #active = false;
  #silence: ReturnType<typeof setTimeout> | undefined;
  #leave: ReturnType<typeof setTimeout> | undefined;

  constructor(document: Document) {
    this.#document = document;
    const { signal } = this.#controller;

    const listen = <K extends keyof DocumentEventMap>(
      type: K,
      listener: (event: DocumentEventMap[K]) => void,
      capture = false
    ) => {
      document.addEventListener(type, listener, { capture, signal });
    };

    listen(
      "dragstart",
      () => {
        this.#internal = true;
      },
      true
    );
    listen(
      "dragend",
      () => {
        this.#internal = false;
        this.#reset();
      },
      true
    );
    listen("dragenter", (event) => {
      this.#over(event);
    });
    listen("dragover", (event) => {
      this.#over(event);
    });
    listen("dragleave", (event) => {
      this.#leaving(event);
    });
    listen("drop", (event) => {
      this.#drop(event);
    });
    listen("paste", (event) => {
      this.#paste(event);
    });
    listen(
      "pointerdown",
      (event) => {
        this.#promote(event.target);
      },
      true
    );
    listen(
      "focusin",
      (event) => {
        this.#promote(event.target);
      },
      true
    );
    document.defaultView?.addEventListener(
      "blur",
      () => {
        this.#reset();
      },
      { signal }
    );
  }

  get size() {
    return this.#zones.size;
  }

  add(zone: Zone) {
    ranks += 1;
    zone.rank = ranks;
    this.#zones.set(zone.element, zone);
  }

  delete(zone: Zone) {
    this.#zones.delete(zone.element);
  }

  destroy() {
    this.#controller.abort();
    this.#clearTimers();
  }

  /**
   * The zone that receives files at `target`: the nearest dropzone around it, or else the page
   * dropzone used or mounted most recently. A disabled dropzone under the pointer blocks the
   * drop rather than passing it on.
   */
  resolve(target: EventTarget | null): Resolution {
    let node = target instanceof Node ? target : null;

    while (node) {
      const zone =
        node instanceof HTMLElement ? this.#zones.get(node) : undefined;

      if (zone) {
        if (zone.element.closest('[inert], [hidden], [aria-hidden="true"]')) {
          break;
        }

        return { zone: zone.isDisabled() ? null : zone, hit: zone };
      }

      node = node.parentNode;
    }

    let page: Zone | null = null;

    for (const zone of this.#zones.values()) {
      if (zone.element.closest('[inert], [hidden], [aria-hidden="true"]')) {
        continue;
      }

      if (
        zone.target === "page" &&
        !zone.isDisabled() &&
        (page === null || zone.rank > page.rank)
      ) {
        page = zone;
      }
    }

    return { zone: page, hit: null };
  }

  #isFileDrag(event: DragEvent) {
    return !this.#internal && isFileTransfer(event.dataTransfer?.types);
  }

  #over(event: DragEvent) {
    if (!this.#isFileDrag(event)) {
      return;
    }

    // Keep the browser from opening the file in place of the page.
    event.preventDefault();
    this.#clearTimers();
    this.#active = true;
    this.#silence = setTimeout(() => {
      this.#reset();
    }, SILENCE_MS);

    const { zone, hit } = this.resolve(event.target);

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = zone ? "copy" : "none";
    }

    this.#show(zone, hit);
  }

  #leaving(event: DragEvent) {
    if (!this.#active || event.relatedTarget !== null) {
      return;
    }

    const view = this.#document.defaultView;

    const outside = view !== null && isAtEdge(event, view);

    clearTimeout(this.#leave);
    this.#leave = setTimeout(
      () => {
        this.#reset();
      },
      outside ? 0 : LEAVE_MS
    );
  }

  #drop(event: DragEvent) {
    const files = this.#isFileDrag(event);
    this.#internal = false;
    this.#reset();

    // An editor or nested handler that took the drop has prevented it.
    if (!files || event.defaultPrevented || !event.dataTransfer) {
      return;
    }

    event.preventDefault();

    const { zone, hit } = this.resolve(event.target);
    const transfer = readTransfer(event.dataTransfer);

    (zone ?? hit)?.receive(transfer.files, transfer.folders, "drop", event);
  }

  #paste(event: ClipboardEvent) {
    const data = event.clipboardData;

    // Text fields and editors keep their own paste, including files they accept.
    if (
      event.defaultPrevented ||
      !data ||
      data.files.length === 0 ||
      isEditable(event.target)
    ) {
      return;
    }

    const { zone, hit } = this.resolve(event.target);

    if (!(zone ?? hit)) {
      return;
    }

    event.preventDefault();
    (zone ?? hit)?.receive([...data.files], new Set(), "paste", event);
  }

  #promote(target: EventTarget | null) {
    let node = target instanceof Node ? target : null;

    while (node) {
      const zone =
        node instanceof HTMLElement ? this.#zones.get(node) : undefined;

      if (zone) {
        ranks += 1;
        zone.rank = ranks;
      }

      node = node.parentNode;
    }
  }

  #show(destination: Zone | null, hit: Zone | null) {
    for (const zone of this.#zones.values()) {
      const next: ZoneDragState = {
        dragging: zone === destination,
        over: zone === hit,
      };

      if (
        next.dragging !== zone.state.dragging ||
        next.over !== zone.state.over
      ) {
        zone.state = next;
        zone.update(next);
      }
    }
  }

  #clearTimers() {
    clearTimeout(this.#silence);
    clearTimeout(this.#leave);
  }

  #reset() {
    this.#clearTimers();
    this.#active = false;
    this.#show(null, null);
  }
}

const routers = new WeakMap<Document, DropRouter>();

/**
 * Registers a dropzone with the one router of its document, creating the router's listeners
 * with the first dropzone and removing them with the last.
 */
const registerZone = (zone: Omit<Zone, "rank" | "state">): (() => void) => {
  const document = zone.element.ownerDocument;
  let router = routers.get(document);

  if (!router) {
    router = new DropRouter(document);
    routers.set(document, router);
  }

  const record: Zone = { ...zone, rank: 0, state: IDLE };
  router.add(record);

  return () => {
    router.delete(record);

    if (record.state !== IDLE) {
      record.update(IDLE);
    }

    if (router.size === 0) {
      router.destroy();
      routers.delete(document);
    }
  };
};

export { registerZone };

export type { DropzoneTarget, ZoneDragState };
