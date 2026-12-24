import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@erbium/ui-native/components/accordion";

const Example = () => (
  <Accordion defaultValue={["shipping"]}>
    <AccordionItem value="shipping">
      <AccordionTrigger>When will it arrive?</AccordionTrigger>
      <AccordionContent>In two to four days.</AccordionContent>
    </AccordionItem>
    <AccordionItem value="returns">
      <AccordionTrigger>Can I send it back?</AccordionTrigger>
      <AccordionContent>Yes, within thirty days.</AccordionContent>
    </AccordionItem>
  </Accordion>
);

export default Example;
