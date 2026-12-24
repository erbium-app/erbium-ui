import { componentReferences } from "@erbium/content/markdown";
import {
  showcaseExamples,
  showcaseUsageSource,
  showcaseStoryFiles,
} from "@erbium/showcase/docs/metadata";
import matter from "gray-matter";
import { changelogMarkdown } from "virtual:docs-catalog";
import nativeDocuments from "virtual:docs-native";

import { installation, installationMarkdown } from "@/build/content/install";
import { site } from "@/config/site";
import {
  components,
  guides,
  isInstallable,
  nativePages,
} from "@/content/catalog";
import { withoutStepMarkers } from "@/content/steps";

import surfaces from "@ui/src/styles/surfaces.css?raw";
import theme from "@ui/src/styles/theme.css?raw";
export { site } from "@/config/site";

const documents = import.meta.glob<string>(
  "../../../../../packages/content/**/*.md",
  {
    eager: true,
    query: "?raw",
    import: "default",
  }
);

const contentRoot = "../../../../../packages/content/";

export const markdownPath = (route: string) =>
  route === "/" ? "/index.md" : `${route}.md`;

const absolute = (path: string) => `${site}${path}`;

const document = (path: string) => {
  const raw = documents[`${contentRoot}${path}`];
  if (!raw) throw new Error(`Missing agent documentation: ${path}`);
  const parsed = matter(raw);
  return { frontmatter: parsed.data, content: parsed.content };
};

const body = (path: string) => {
  return rewriteLinks(withoutStepMarkers(document(path).content.trim()));
};

const code = (path: string, source: string) => {
  const runs = source.match(/`+/g) ?? [];
  const fence = "`".repeat(Math.max(3, ...runs.map((run) => run.length + 1)));
  const language = path.split(".").at(-1) ?? "text";
  return `### ${path}\n\n${fence}${language}\n${source}\n${fence}`;
};

const rewriteLinks = (markdown: string) => {
  return markdown.replace(
    /\]\(\/(?!\/)([^)]+)\)/g,
    (_, path: string) => `](${absolute(`/${path}`)})`
  );
};

export interface AgentPage {
  route: string;
  title: string;
  description: string;
  section: string;
  markdown: string;
}

const page = (
  route: string,
  title: string,
  description: string,
  section: string,
  content: string
): AgentPage => {
  return {
    route,
    title,
    description,
    section,
    markdown: `# ${title}\n\n> ${description}\n\nSource: ${absolute(route)}\n\n${content}\n`,
  };
};

export const agentPages: AgentPage[] = guides.map((guide) =>
  page(
    guide.href,
    guide.title,
    guide.description,
    guide.section,
    guide.file === "changelog"
      ? `${body("changelog.md")}\n\n${rewriteLinks(changelogMarkdown)}`
      : body(`${guide.file}.md`)
  )
);

for (const component of components) {
  if (component.name === "colors") {
    agentPages.push(
      page(
        component.href,
        component.title,
        component.description,
        component.section,
        `${body("components/colors/index.md")}\n\n## Theme CSS\n\nInstall @erbium/styles for complete surface recipes. These source files define the color system.\n\n${code("theme.css", theme)}\n\n${code("surfaces.css", surfaces)}`
      )
    );
    continue;
  }
  if (component.kind === "primitive") {
    agentPages.push(
      page(
        component.href,
        component.title,
        component.description,
        component.section,
        body(`${component.file}.md`)
      )
    );
    continue;
  }
  const included = new Set<string>();
  const blocks = [
    ...(isInstallable(component)
      ? [installationMarkdown(component.name, site)]
      : []),
    body(`${component.file}.md`),
  ];
  if (isInstallable(component)) {
    const { file } = installation(component.name);
    blocks.push("## Component source", code(file.path, file.code));
  }
  blocks.push("## Interactive examples");
  for (const example of showcaseExamples(component.name)) {
    blocks.push(
      `## ${example.title}`,
      body(`components/${component.name}/${example.slug}.md`)
    );
    for (const file of example.usage) {
      if (included.has(file)) continue;
      included.add(file);
      blocks.push(code(file.replace(/^src\//u, ""), showcaseUsageSource(file)));
    }
  }
  const stories = showcaseStoryFiles(component.name);
  if (stories && component.kind !== "foundation") {
    blocks.push(
      "## Portable Storybook stories",
      "These files use the registry's installable local import paths. Install the corresponding stories registry item to include its dependencies."
    );
    for (const file of stories) {
      if (included.has(file.path)) continue;
      included.add(file.path);
      blocks.push(code(`packages/showcase/${file.path}`, file.content));
    }
  }
  const references = componentReferences(component.name);
  if (references) blocks.push(references);
  agentPages.push(
    page(
      component.href,
      component.title,
      component.description,
      component.section,
      blocks.join("\n\n")
    )
  );
}
// Landing pages also expose the source of the examples they render.
for (const [route, names] of [["/", ["card", "input", "switch"]]] as const) {
  const landing = agentPages.find((entry) => entry.route === route)!;
  landing.markdown += `\n## Showcased components\n\n${names.map((name) => agentPages.find((entry) => entry.route === components.find((item) => item.name === name)!.href)!.markdown).join("\n\n---\n\n")}`;
}

const nativeAgentPages = nativePages.map((entry) =>
  page(
    entry.href,
    entry.kind === "primitive"
      ? `${entry.title} primitive for React Native`
      : `${entry.title} for React Native`,
    entry.description,
    entry.section,
    rewriteLinks(withoutStepMarkers(nativeDocuments[entry.href] ?? ""))
  )
);

/** Every page of both platforms. The web's come first, so a bare name finds them first. */
export const allAgentPages = [...agentPages, ...nativeAgentPages];

const indexed = (pages: readonly AgentPage[]) =>
  pages.map(({ markdown: _markdown, ...entry }) => ({
    ...entry,
    url: absolute(entry.route),
    markdownUrl: absolute(markdownPath(entry.route)),
    jsonUrl: absolute(
      `/api/docs/${entry.route === "/" ? "index" : entry.route.slice(1)}.json`
    ),
  }));

export const pageIndex = indexed(allAgentPages);

/** The links of an `llms.txt`, by section. */
const linkList = (pages: readonly AgentPage[]) => {
  const entries = indexed(pages);

  return [...new Set(entries.map((entry) => entry.section))]
    .map(
      (section) =>
        `## ${section}\n\n${entries
          .filter((entry) => entry.section === section)
          .map(
            (entry) =>
              `- [${entry.title}](${entry.markdownUrl}): ${entry.description}`
          )
          .join("\n")}`
    )
    .join("\n\n");
};

export const llmsIndex = `# Erbium UI\n\n> Accessible React components with shared Markdown documentation and runnable examples.\n\nInstall through shadcn or use the Erbium CLI for tracked updates. Use \`erbium search\` and \`erbium docs\` to discover items. Read the installation guide first. Usage examples use the default Shadcn import aliases.\n\n## Agent resources\n\n- [Full documentation](${site}/llms-full.txt): Every page with component and example source.\n- [Page index](${site}/api/docs.json): JSON catalog linking Markdown and JSON pages.\n- [OpenAPI](${site}/openapi.json): Read-only documentation API.\n- [Agent discovery](${site}/agent-readability.json)\n- [Usage skill](${site}/.well-known/agent-skills/erbium-ui/SKILL.md)\n- [Sitemap](${site}/sitemap-index.xml)\n- [React Native](${site}/docs/native/llms.txt): The components for React Native, with their own index.\n\n${linkList(agentPages)}\n`;

export const nativeLlmsIndex = `# Erbium UI for React Native\n\n> Accessible React Native components for Expo apps, styled with Uniwind.\n\nComponents are source files you own. Read the installation guide first, then use \`erbium search\` and \`erbium add\`. For React on the web, read [llms.txt](${site}/llms.txt) instead.\n\n- [Full documentation](${site}/docs/native/llms-full.txt): Every page with its examples and API.\n\n${linkList(nativeAgentPages)}\n`;

export const nativeLlmsFull = nativeAgentPages
  .map((entry) => entry.markdown)
  .join("\n\n---\n\n");

export const llmsFull = agentPages
  .map((entry) => entry.markdown)
  .join("\n\n---\n\n");
