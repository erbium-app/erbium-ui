import type { Plugin } from "vite";

export interface IconsOptions {
  /**
   * The folder with the app's own SVG files, relative to the Vite root. An icon is named after its
   * file, and one with the name of an Erbium icon replaces it.
   * @default "src/icons"
   */
  dir?: string;
  /**
   * Whether to include the Erbium set, which Erbium components draw from.
   * @default true
   */
  base?: boolean;
}

/**
 * Serves every icon from one sprite file: the Erbium set, the SVG files in `src/icons` of the app,
 * and those of the Erbium package it uses in a monorepo.
 */
export declare const icons: (options?: IconsOptions) => Plugin;
