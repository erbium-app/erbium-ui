import { CodeBlock } from "@erbium/ui/blocks/code-block";
import { Button } from "@erbium/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@erbium/ui/components/collapsible";
import { Link } from "@erbium/ui/components/link";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";
import {
  Steps,
  StepsContent,
  StepsDescription,
  StepsItem,
  StepsMarker,
  StepsTitle,
} from "@erbium/ui/components/steps";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@erbium/ui/components/tabs";
import { Fragment, Suspense, use } from "react";
import type { ReactNode } from "react";

import type { DocPage } from "@/content/types";

import { registrySource } from "./installation-source";
import { PackageCommand } from "./package-command";

type InstallationData = NonNullable<DocPage["installation"]>;

type SharedFile = InstallationData["shared"][number];

export const installationId = "installation";

/** Files are shown from the source root of the Vite app that the guide sets up. */
const sourcePath = (path: string) => `src/${path}`;

const languageOf = (path: string) => path.split(".").at(-1);

const SharedSource = ({ item, path }: SharedFile) => {
  const code = use(registrySource(item));

  return code === null ? (
    <p role="alert" className="text-caption text-error">
      This file did not load. Close it and open it again.
    </p>
  ) : (
    <CodeBlock wrap code={code} language={languageOf(path)} />
  );
};

/** One of the files that components share. Its source loads when it is opened. */
const SharedFileItem = (file: SharedFile) => (
  <li>
    <Collapsible>
      <CollapsibleTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="max-w-full justify-start"
          />
        }
      >
        <RotatingChevron className="size-4" />
        <bdi dir="ltr" className="truncate">
          {sourcePath(file.path)}
        </bdi>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="py-2">
          <Suspense
            fallback={
              // As many empty lines as the file has, so its source lands in place.
              <div aria-busy="true">
                <CodeBlock
                  code={"\n".repeat(file.lines - 1)}
                  language={languageOf(file.path)}
                />
              </div>
            }
          >
            <SharedSource {...file} />
          </Suspense>
        </div>
      </CollapsibleContent>
    </Collapsible>
  </li>
);

const Step = ({
  children,
  title,
}: {
  children: ReactNode;
  title: ReactNode;
}) => (
  <StepsItem>
    <StepsMarker />
    <StepsContent className="flex flex-col gap-related">
      <StepsTitle>{title}</StepsTitle>
      {children}
    </StepsContent>
  </StepsItem>
);

const ManualSteps = ({ files, packages, shared }: InstallationData) => (
  <Steps>
    {packages.length > 0 && (
      <Step title="Install the packages">
        <PackageCommand code={`bun add ${packages.join(" ")}`} />
      </Step>
    )}
    <Step title="Set up the styles and icons">
      <StepsDescription>
        Once for your app, as the{" "}
        <Link to="/docs/$" params={{ _splat: "installation" }}>
          installation guide
        </Link>{" "}
        describes.
      </StepsDescription>
    </Step>
    <Step title="Copy the source into your project">
      {files.map(({ code, path }) => (
        <CodeBlock
          key={path}
          wrap
          code={code}
          language={languageOf(path)}
          title={sourcePath(path)}
        />
      ))}
    </Step>
    {shared.length > 0 && (
      <Step title="Copy the files it uses">
        <StepsDescription>
          Skip the ones you already have. Components share them.
        </StepsDescription>
        <ul className="-ms-2 flex flex-col">
          {shared.map((file) => (
            <SharedFileItem key={file.path} {...file} />
          ))}
        </ul>
      </Step>
    )}
    <Step title="Check the imports">
      <StepsDescription>
        The files import from the default <code>@/</code> aliases. Change them
        if yours differ.
      </StepsDescription>
    </Step>
  </Steps>
);

/** How to install the page's component: with one command, or by copying its source. */
export const Installation = ({
  installation,
}: {
  installation: InstallationData | undefined;
}) =>
  installation && (
    <section id={installationId} className="my-10 scroll-mt-8">
      <h2 className="text-title font-semibold">Installation</h2>
      <Tabs defaultValue="command" className="mt-4">
        <TabsList aria-label="Installation">
          <TabsTrigger value="command">Command</TabsTrigger>
          <TabsTrigger value="manual">Manual</TabsTrigger>
        </TabsList>
        <TabsContent value="command" className="flex flex-col gap-related">
          <PackageCommand code={installation.command} />
          <p className="text-caption text-muted-foreground">
            Then import from{" "}
            {installation.imports.map((path, index) => (
              <Fragment key={path}>
                {index > 0 && ", "}
                <code>{path}</code>
              </Fragment>
            ))}
            . To update it later, track it with the{" "}
            <Link to="/docs/$" params={{ _splat: "cli" }}>
              Erbium CLI
            </Link>
            .
          </p>
        </TabsContent>
        <TabsContent value="manual" className="pt-2">
          <ManualSteps {...installation} />
        </TabsContent>
      </Tabs>
    </section>
  );
