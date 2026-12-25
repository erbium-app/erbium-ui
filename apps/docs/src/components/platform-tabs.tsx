import { Tabs, TabsList, TabsTrigger } from "@erbium/ui/components/tabs";
import { useRouter } from "@tanstack/react-router";

const platforms = [
  { title: "Web", to: "/", value: "web" },
  { title: "React Native", value: "native" },
] as const;

export type Platform = (typeof platforms)[number]["value"];

/** Switches between the web and React Native documentation from the sidebar header. */
export const PlatformTabs = ({ platform }: { platform: Platform }) => {
  const router = useRouter();

  return (
    <Tabs
      value={platform}
      onValueChange={(value) => {
        if (value === platform) {
          return;
        }

        if (value === "native") {
          void router.navigate({
            to: "/docs/$",
            params: { _splat: "native" },
          });
        } else if (value === "web") {
          void router.navigate({ to: "/" });
        }
      }}
      className="w-full"
    >
      <TabsList aria-label="Platform" className="w-full">
        {platforms.map(({ title, value }) => (
          <TabsTrigger key={value} value={value}>
            {title}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
};
