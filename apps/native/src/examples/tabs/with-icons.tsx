import { Icon } from "@erbium/ui-native/components/icon";
import { Tabs, TabsList, TabsTrigger } from "@erbium/ui-native/components/tabs";

const Example = () => (
  <Tabs className="self-center" defaultValue="list">
    <TabsList>
      <TabsTrigger value="list">
        <Icon name="list" />
        List
      </TabsTrigger>
      <TabsTrigger value="grid">
        <Icon name="layout-grid" />
        Grid
      </TabsTrigger>
      <TabsTrigger disabled value="map">
        <Icon name="map" />
        Map
      </TabsTrigger>
    </TabsList>
  </Tabs>
);

export default Example;
