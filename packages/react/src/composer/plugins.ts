import type { ComposerPresetOptions } from "#editor/presets/composer";
import type {
  EditorSuggestionSources,
  Provider,
} from "#editor/suggestion/source";

interface ComposerPlugin {
  id: string;
  label: string;
  mentions?: Provider;
  commands?: Provider;
  completion?: ComposerPresetOptions["completion"];
  extensions?: ComposerPresetOptions["extensions"];
}

/** Compose once per editor configuration. Providers receive the live scope and cancellation signal. */
const composeComposerPlugins = (plugins: readonly ComposerPlugin[]) => {
  const ids = new Set<string>();
  const sources: EditorSuggestionSources = {};
  const preset: ComposerPresetOptions = { extensions: [] };
  const mentions = [];
  const commands = [];

  for (const {
    id,
    label,
    extensions,
    completion,
    mentions: files,
    commands: actions,
  } of plugins) {
    if (!id.trim() || ids.has(id)) {
      throw new Error(
        `Expected a unique composer plugin ID, received "${id}".`
      );
    }

    ids.add(id);

    if (completion && preset.completion) {
      throw new Error("Only one composer plugin can own inline completion.");
    }

    if (files) {
      mentions.push({ ...files, id, label });
    }

    if (actions) {
      commands.push({ ...actions, id, label });
    }

    if (extensions) {
      preset.extensions?.push(...extensions);
    }

    preset.completion ??= completion;
  }

  if (mentions.length) {
    sources["@"] = { providers: mentions };
  }

  if (commands.length) {
    sources["/"] = { providers: commands };
  }

  return { preset, sources };
};

export { composeComposerPlugins };

export type { ComposerPlugin };
