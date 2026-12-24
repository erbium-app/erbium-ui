/** A page of the React Native documentation, as the site's catalog lists it. */
export interface NativePage {
  /** The web page about the same thing, if there is one. */
  counterpart?: string | undefined;
  description: string;
  /** The Markdown file under packages/content/native, without its extension. */
  file: string;
  href: string;
  kind: "component" | "guide" | "primitive";
  name: string;
  section: string;
  /** The source it documents, from the repository root. */
  source?: string;
  title: string;
}

/** What a native page needs to know of the web's pages. */
export interface CatalogEntry {
  href: string;
  kind: string;
  name: string;
}
