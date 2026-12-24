import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@erbium/ui-native/components/empty";
import { Stack, useLocalSearchParams } from "expo-router";

import { PagerScreen } from "@/components/pager-screen";
import { examples, titleOf } from "@/lib/examples";

const ComponentScreen = () => {
  const { name } = useLocalSearchParams<{ name: string }>();
  const pages = examples.get(name);
  const title = titleOf(name);

  return pages === undefined ? (
    <>
      <Stack.Screen options={{ title }} />
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No examples</EmptyTitle>
          <EmptyDescription>Add one in src/examples/{name}.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </>
  ) : (
    <PagerScreen pages={pages} title={title} />
  );
};

export default ComponentScreen;
