#!/usr/bin/env node
import { realpath } from "node:fs/promises";
import path from "node:path";

import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Console, Effect } from "effect";
import { Argument, CliError, Command, Flag } from "effect/cli";

import {
  changes,
  defaultDocs,
  docsSite,
  documentation,
  history,
  initialize,
  registryDocumentation,
  search,
} from "#discovery";
import { runOperation } from "#operations";
import packageJson from "#package.json" with { type: "json" };
import { plannedInstalls } from "#packages";
import { hasRegistryConfig, usesNativeRegistry } from "#registry-config";
import {
  buildRegistry,
  serveRegistry,
  validateRegistry,
} from "#registry-tools";
import { usage } from "#usage";
import { locateProject } from "#workspace";

const cwd = Flag.String("cwd").pipe(
  Flag.withDescription(
    "Look for the project from this directory (default: current directory)"
  ),
  Flag.withDefault(".")
);

const registry = Flag.String("registry").pipe(
  Flag.withDescription(
    "Use this managed registry directory or URL for this command"
  ),
  Flag.withDefault("")
);

const json = Flag.Boolean("json").pipe(
  Flag.withDescription("Print machine-readable JSON"),
  Flag.withDefault(false)
);

const commands = {
  add: "Install components and track the source you received",
  adopt: "Track an existing shadcn install that matches the current revision",
  check: "Verify tracked files and package declarations offline",
  diff: "Compare the installed baseline with upstream or your local edits",
  remove: "Stop tracking items and delete their unedited files",
  status: "Show local changes and available revisions",
  update: "Merge registry changes into tracked source",
} as const;

type Result = Awaited<ReturnType<typeof runOperation>>;

type Report = Extract<Result, readonly unknown[]>[number];

const reportLine = (entry: Report): string[] => {
  if ("diff" in entry) {
    return entry.diff.length === 0 ? [] : [`${entry.target}\n${entry.diff}`];
  }

  const states = [
    ...(entry.removed ? ["removed upstream"] : []),
    ...(entry.updateAvailable ? ["update available"] : []),
  ];

  const files = entry.files.flatMap((file) => {
    const conditions = [
      ...(file.missing ? ["missing"] : []),
      ...(file.conflict ? ["unresolved conflict"] : []),
      ...(file.modified ? ["modified locally"] : []),
    ];

    return conditions.length === 0
      ? []
      : [`  ${file.target}  ${conditions.join(", ")}`];
  });

  return [
    `${entry.id}  ${states.length === 0 ? "current" : states.join(", ")}`,
    ...files,
  ];
};

type Retired = Extract<Result, { retired: unknown }>["retired"];

const retiredLines = (retired: Retired): string[] => {
  if (retired.length === 0) {
    return [];
  }

  const items = retired.flatMap(({ id, removedOn, importedBy }) => {
    const when = removedOn === undefined ? "" : ` on ${removedOn}`;
    const gone = `${id} was removed from the registry${when}.`;
    const command = `erbium remove ${id}`;

    if (importedBy === undefined) {
      return [`${gone} Remove your imports of its files, then run ${command}.`];
    }

    return importedBy.length === 0
      ? [`${gone} Nothing imports it, so run ${command}.`]
      : [
          `${gone} Remove it from your code, then run ${command}. Still imported by:`,
          ...importedBy.map((file) => `  ${file}`),
        ];
  });

  return [
    ...items,
    `The changelog says what changed and how to upgrade: ${docsSite}/docs/changelog`,
  ];
};

const render = (result: Result, jsonOutput: boolean): string => {
  if (jsonOutput) {
    return JSON.stringify(result, null, 2);
  }

  if (Array.isArray(result)) {
    return result.length === 0
      ? "No tracked items."
      : result.flatMap(reportLine).join("\n");
  }

  if ("steps" in result) {
    return result.steps
      .flatMap(({ step, ok, notes }) => [
        `${step}: ${ok ? "passed" : "failed"}`,
        ...notes,
      ])
      .join("\n");
  }

  if ("removed" in result) {
    const verb = result.dryRun ? "Would remove" : "Removed";
    const deletion = result.dryRun ? "would be deleted" : "deleted";

    return [
      `${verb} ${result.removed.length} items. ${result.deleted.length} source files ${deletion}.`,
      ...result.kept.map((file) => `Kept ${file}. It has local edits.`),
    ].join("\n");
  }

  const action = result.dryRun ? "Would track" : "Tracked";
  const change = result.dryRun ? "would change" : "changed";

  const summary =
    result.items.length > 0
      ? `${action} ${result.items.length} items. ${result.files.length} source files ${change}.`
      : "No updates to apply.";

  const dropped = result.dropped.map(
    (file) => `Kept ${file}. The item no longer ships it.`
  );

  const dependencies = plannedInstalls(result.packages);

  const packages = [];

  if (dependencies.length > 0 && (result.skipInstall || result.dryRun)) {
    const actionLabel = result.skipInstall
      ? "Install separately:"
      : "Would install";

    packages.push(`${actionLabel} ${dependencies.join(", ")}.`);
  }

  const unneeded = result.packages.unneeded.map(
    ({ declaredIn, name }) =>
      `No installed item uses ${name} any more. Remove it from ${declaredIn.join(", ")} once your own code does not import it.`
  );

  const conflicts = result.conflicts.map(
    (file) =>
      `${result.dryRun ? "Would write" : "Wrote"} conflict markers in ${file}.`
  );

  const retired = retiredLines(result.retired);

  return [
    summary,
    ...conflicts,
    ...dropped,
    ...retired,
    ...unneeded,
    ...result.packages.ranges,
    ...result.packages.behind,
    ...packages,
  ].join("\n");
};

const visibleFlag = <A>(visible: boolean, flag: Flag.Flag<A>) =>
  visible ? flag : Flag.withHidden(flag);

const needsItem = new Set<keyof typeof commands>(["add", "adopt", "remove"]);

const operation = (mode: keyof typeof commands) => {
  const writes =
    mode === "add" ||
    mode === "adopt" ||
    mode === "update" ||
    mode === "remove";

  const installs = mode === "add" || mode === "update";

  const item = Argument.String("item").pipe(
    Argument.withDescription(
      "Erbium item name, such as button or @erbium-examples/button-demo"
    )
  );

  const common = {
    cwd,
    json,
    registry:
      mode === "check" || mode === "remove"
        ? Flag.withHidden(registry)
        : registry,
    dryRun: visibleFlag(
      writes,
      Flag.Boolean("dry-run").pipe(
        Flag.withDescription(
          "Plan file and dependency changes without applying them"
        ),
        Flag.withDefault(false)
      )
    ),
    local: visibleFlag(
      mode === "diff",
      Flag.Boolean("local").pipe(
        Flag.withDescription(
          "Compare the installed baseline with the local files offline"
        ),
        Flag.withDefault(false)
      )
    ),
    at: visibleFlag(
      mode === "adopt",
      Flag.String("at").pipe(
        Flag.withDescription(
          "Adopt from a published Git commit or unique commit prefix"
        ),
        Flag.withDefault("")
      )
    ),
    only: visibleFlag(
      mode === "check",
      Flag.String("only").pipe(
        Flag.withDescription(
          "Run comma-separated checks: config, provenance, dependencies, imports"
        ),
        Flag.withDefault("")
      )
    ),
    names:
      mode === "diff"
        ? item.pipe(Argument.map((name) => [name]))
        : item.pipe(Argument.variadic({ min: needsItem.has(mode) ? 1 : 0 })),
  };

  const config = installs
    ? {
        ...common,
        skipInstall: Flag.Boolean("skip-install").pipe(
          Flag.withDescription(
            "Track source and report missing packages for separate installation"
          ),
          Flag.withDefault(false)
        ),
        overwrite: Flag.Boolean("overwrite").pipe(
          Flag.withDescription("Replace selected files with registry copies"),
          Flag.withDefault(false)
        ),
        conflictMarkers: Flag.Boolean("conflict-markers").pipe(
          Flag.withDescription(
            "Write overlapping edits with Git conflict markers"
          ),
          Flag.withDefault(false)
        ),
      }
    : common;

  return Command.make(mode, config, (options) =>
    Effect.gen(function* runCommand() {
      const { project, result } = yield* Effect.tryPromise({
        try: async () => {
          const directory = await locateProject(options.cwd);

          return {
            project: path.relative(await realpath(options.cwd), directory),
            result: await runOperation(mode, { ...options, cwd: directory }),
          };
        },
        catch: (cause) => new CliError.UserError({ cause }),
      });

      // File paths below are relative to the project, so say which one was found.
      if (project.length > 0 && !options.json) {
        yield* Console.log(`Project: ${project}`);
      }

      const output = render(result, options.json);

      if (output.length > 0) {
        yield* Console.log(output);
      }

      if ("ok" in result && !result.ok) {
        yield* new CliError.UserError({
          cause: new Error("Erbium check failed."),
        });
      }
    })
  ).pipe(Command.withDescription(commands[mode]));
};

const query = <A, Args extends readonly unknown[]>(
  work: (...args: Args) => Promise<A>,
  args: Args,
  print: (result: A) => string
) =>
  Effect.gen(function* runQuery() {
    const result = yield* Effect.tryPromise({
      try: async () => await work(...args),
      catch: (cause) => new CliError.UserError({ cause }),
    });

    yield* Console.log(print(result));
  });

const data = JSON.stringify;

const init = Command.make(
  "init",
  {
    cwd,
    json,
    registry: registry.pipe(
      Flag.withDescription("Save a managed registry directory or URL")
    ),
    headers: Flag.String("header").pipe(
      Flag.withDescription(
        `Save a header template such as 'Authorization: Bearer \${TOKEN}'`
      ),
      Flag.atLeast(0)
    ),
    native: Flag.Boolean("native").pipe(
      Flag.withDescription(
        "Set up a React Native project, with a components.json if it has none"
      ),
      Flag.withDefault(false)
    ),
    agents: Flag.Boolean("agents").pipe(
      Flag.withDescription("Write the Erbium skill and add it to AGENTS.md"),
      Flag.withDefault(false)
    ),
  },
  (options) =>
    query(
      async () =>
        await initialize(
          // A native app may have no components.json to be found by.
          options.native
            ? await realpath(options.cwd)
            : await locateProject(options.cwd, true),
          options
        ),
      [],
      (files) =>
        options.json ? data(files) : files.join("\n") || "Erbium is configured."
    )
).pipe(
  Command.withDescription(
    "Configure the Erbium registries in a shadcn or React Native project"
  )
);

const searchCommand = Command.make(
  "search",
  {
    cwd,
    registry,
    json,
    terms: Argument.String("term").pipe(Argument.variadic()),
  },
  (options) =>
    query(
      async () =>
        await search(
          await locateProject(options.cwd),
          options.registry,
          options.terms
        ),
      [],
      (items) =>
        options.json
          ? data(items)
          : items
              .map((item) =>
                `${item.id}  ${item.description?.split("\n")[0] ?? ""}`.trimEnd()
              )
              .join("\n")
    )
).pipe(Command.withDescription("Find registry items by name and description"));

const docs = Command.make(
  "docs",
  {
    cwd,
    registry,
    topic: Argument.String("topic").pipe(Argument.withDefault("installation")),
    site: Flag.String("site").pipe(
      Flag.withDescription(
        "Read a guide from this docs site (public site by default)"
      ),
      Flag.withDefault("")
    ),
  },
  (options) =>
    query(
      async () => {
        const project = await locateProject(options.cwd);

        const native = await usesNativeRegistry(project);

        if (
          options.registry ||
          (!options.site && !native && (await hasRegistryConfig(project)))
        ) {
          return await registryDocumentation(
            project,
            options.registry,
            options.topic
          );
        }

        return await documentation(
          options.topic,
          options.site || defaultDocs,
          native
        );
      },
      [],
      (markdown) => markdown
    )
).pipe(Command.withDescription("Read Erbium documentation as Markdown"));

const historyCommand = Command.make(
  "history",
  {
    cwd,
    registry,
    json,
    item: Argument.String("item"),
  },
  (options) =>
    query(
      async () =>
        await history(
          await locateProject(options.cwd),
          options.registry,
          options.item
        ),
      [],
      (releases) =>
        options.json
          ? data(releases)
          : releases
              .map(
                ({ revision, commit, date, current }) =>
                  `${revision}  ${commit ?? ""}  ${date ?? ""}${current ? "  current" : ""}`
              )
              .join("\n")
    )
).pipe(Command.withDescription("Show published revisions of an item"));

const changesCommand = Command.make(
  "changes",
  {
    cwd,
    registry,
    json,
    items: Argument.String("item").pipe(Argument.variadic()),
  },
  (options) =>
    query(
      async () =>
        await changes(
          await locateProject(options.cwd),
          options.registry,
          options.items
        ),
      [],
      (releases) =>
        options.json
          ? data(releases)
          : releases
              .map(
                ({ commit, date, title, items }) =>
                  `${date.slice(0, 10)}  ${title ?? commit.slice(0, 12)}\n  ${items.map((id) => id.replace("@erbium/", "")).join(", ")}`
              )
              .join("\n") || "Every tracked item is current."
    )
).pipe(
  Command.withDescription(
    "Show what changed in the registry since your items were installed"
  )
);

const usageCommand = Command.make(
  "usage",
  {
    cwd,
    registry,
    json,
    offline: Flag.Boolean("offline").pipe(
      Flag.withDescription("Skip registry lookups and report local usage"),
      Flag.withDefault(false)
    ),
    repo: Flag.String("repo").pipe(
      Flag.withDescription("Scan a temporary checkout of this Git repository"),
      Flag.withDefault("")
    ),
    github: Flag.String("github").pipe(
      Flag.withDescription(
        "Scan repositories visible to the GitHub CLI in this organization"
      ),
      Flag.withDefault("")
    ),
  },
  (options) =>
    query(
      usage,
      [
        options.cwd,
        options.registry,
        options.offline,
        options.repo,
        options.github,
      ],
      (projects) =>
        options.json
          ? data(projects)
          : projects
              .flatMap(({ project, items }) =>
                items.map(
                  (item) =>
                    `${project}  ${item.id}  ${item.importedBy.length} importing files${item.updateAvailable ? "  update available" : ""}`
                )
              )
              .join("\n") || "No tracked projects."
    )
).pipe(
  Command.withDescription(
    "Show tracked items and their imports in a Git repository"
  )
);

const registryCommands = Command.make("registry").pipe(
  Command.withDescription(
    "Build, validate, and serve a versioned Erbium registry"
  ),
  Command.withSubcommands([
    Command.make(
      "build",
      {
        cwd,
        input: Argument.String("catalog").pipe(
          Argument.withDescription(
            "Path to a shadcn catalog with inlined file contents"
          )
        ),
        examples: Flag.String("examples").pipe(
          Flag.withDescription(
            "Include a second catalog for @erbium-examples items"
          ),
          Flag.withDefault("")
        ),
        storybook: Flag.String("storybook").pipe(
          Flag.withDescription(
            "Include a static Storybook build for item previews"
          ),
          Flag.withDefault("")
        ),
        usage: Flag.String("usage").pipe(
          Flag.withDescription("Publish a report from erbium usage --json"),
          Flag.withDefault("")
        ),
        verify: Flag.String("verify").pipe(
          Flag.withDescription("Publish a report from erbium check --json"),
          Flag.withDefault("")
        ),
        noSite: Flag.Boolean("no-site").pipe(
          Flag.withDescription(
            "Publish only the managed and shadcn registry files"
          ),
          Flag.withDefault(false)
        ),
        history: Flag.Boolean("history").pipe(
          Flag.withDescription(
            "Publish revisions from the catalogs’ first-parent Git history"
          ),
          Flag.withDefault(false)
        ),
        out: Flag.String("out").pipe(
          Flag.withDescription(
            "Write artifacts to this directory (default: dist/registry)"
          ),
          Flag.withDefault("dist/registry")
        ),
      },
      (options) =>
        query(
          buildRegistry,
          [options],
          ({ output, count }) => `Built ${count} items in ${output}.`
        )
    ).pipe(
      Command.withDescription("Validate catalogs and write a static registry")
    ),
    Command.make("validate", { cwd, registry }, (options) =>
      query(
        validateRegistry,
        [options.cwd, options.registry],
        (count) => `Validated ${count} items.`
      )
    ).pipe(
      Command.withDescription(
        "Validate a managed registry’s revisions and imports"
      )
    ),
    Command.make(
      "serve",
      {
        cwd,
        directory: Argument.String("directory").pipe(
          Argument.withDefault("dist/registry")
        ),
        port: Flag.Int("port").pipe(
          Flag.withDescription("Listen on this loopback port (default: 4178)"),
          Flag.withDefault(4178)
        ),
      },
      ({ cwd: root, directory, port }) =>
        Effect.gen(function* serve() {
          yield* Console.log(`Serving registry on http://127.0.0.1:${port}/`);
          yield* Effect.tryPromise({
            try: async (signal) => {
              await serveRegistry(root, directory, port, signal);
            },
            catch: (cause) => new CliError.UserError({ cause }),
          });
        })
    ).pipe(
      Command.withDescription(
        "Serve a built registry on loopback for local testing"
      )
    ),
  ])
);

const cli = Command.make("erbium").pipe(
  Command.withDescription("Manage source-owned Erbium UI components"),
  Command.withSubcommands([
    init,
    searchCommand,
    docs,
    historyCommand,
    changesCommand,
    usageCommand,
    registryCommands,
    operation("add"),
    operation("adopt"),
    operation("status"),
    operation("diff"),
    operation("update"),
    operation("remove"),
    operation("check"),
  ])
);

NodeRuntime.runMain(
  Command.run(cli, { version: packageJson.version }).pipe(
    Effect.provide(NodeServices.layer)
  )
);
