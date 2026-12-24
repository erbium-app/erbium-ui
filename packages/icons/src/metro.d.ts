/** The parts of a Metro config the helper reads. Metro's own types are not a dependency. */
export interface MetroConfig {
  projectRoot?: string;
  // oxlint-disable-next-line typescript/no-explicit-any -- The config is Metro's and passes through; its types differ between Metro versions.
  resolver?: any;
  // oxlint-disable-next-line typescript/no-explicit-any, anti-slop/no-unsafe-dictionary-type -- As above.
  [key: string]: any;
}

export interface IconsOptions {
  /** The app's icon folder, from the project root. @default "src/icons" */
  dir?: string;
}

/** Lets an app draw its own SVG files with `Icon`. Wrap it in `withUniwindConfig`, not around it. */
export declare const withErbiumIcons: <TConfig extends MetroConfig>(
  config: TConfig,
  options?: IconsOptions
) => TConfig;
