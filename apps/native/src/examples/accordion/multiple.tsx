import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@erbium/ui-native/components/accordion";

const Example = () => (
  <Accordion defaultValue={["size", "care"]} multiple>
    <AccordionItem value="size">
      <AccordionTrigger>Size</AccordionTrigger>
      <AccordionContent>Runs small. Take one size up.</AccordionContent>
    </AccordionItem>
    <AccordionItem value="care">
      <AccordionTrigger>Care</AccordionTrigger>
      <AccordionContent>Wash cold and dry flat.</AccordionContent>
    </AccordionItem>
    <AccordionItem disabled value="repairs">
      <AccordionTrigger>Repairs</AccordionTrigger>
      <AccordionContent>Not offered yet.</AccordionContent>
    </AccordionItem>
  </Accordion>
);

export default Example;
