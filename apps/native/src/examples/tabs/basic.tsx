import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@erbium/ui-native/components/tabs";

const Example = () => (
  <Tabs className="items-center" defaultValue="account">
    <TabsList>
      <TabsTrigger value="account">Account</TabsTrigger>
      <TabsTrigger value="billing">Billing</TabsTrigger>
    </TabsList>
    <TabsContent value="account">Your name and email.</TabsContent>
    <TabsContent value="billing">Your plan and invoices.</TabsContent>
  </Tabs>
);

export default Example;
