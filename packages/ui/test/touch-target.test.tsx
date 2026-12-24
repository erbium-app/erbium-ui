import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it } from "vite-plus/test";

import { Button } from "#components/button";
import { Calendar } from "#components/calendar";
import { Checkbox } from "#components/checkbox";
import { Menubar, MenubarMenu, MenubarTrigger } from "#components/menubar";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "#components/number-field";
import { RadioGroup, RadioGroupItem } from "#components/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "#components/segmented-control";
import { Select, SelectTrigger, SelectValue } from "#components/select";
import { Slider } from "#components/slider";
import { Switch } from "#components/switch";
import { Tabs, TabsList, TabsTrigger } from "#components/tabs";
import { Toggle } from "#components/toggle";
import { touchTargetViolations } from "#scripts/touch-target";

// jsdom has no Web Animations, which the number field's text morph reads as it unmounts.
Object.assign(Element.prototype, { getAnimations: () => [] });

describe(touchTargetViolations, () => {
  it("rejects decoration that would land on the hit area", () => {
    expect(
      touchTargetViolations(
        "touch-target after:bg-current in-data-today:after:size-0.75 [&::after]:rounded-full pointer-coarse:after:-inset-4 after:content-none"
      )
    ).toStrictEqual([
      "after:bg-current",
      "in-data-today:after:size-0.75",
      "[&::after]:rounded-full",
      "pointer-coarse:after:-inset-4",
      "after:content-none",
    ]);
  });

  it("allows the fine-pointer hit area, other boxes and other elements", () => {
    expect(
      touchTargetViolations(
        "touch-target after:absolute not-pointer-coarse:after:-inset-2 not-pointer-coarse:after:-inset-x-3 before:bg-current *:after:bg-current"
      )
    ).toStrictEqual([]);
    expect(touchTargetViolations("after:bg-current")).toStrictEqual([]);
  });
});

// Lint reads one class string at a time. These merge classes from several files,
// so only the rendered class names show what meets on an element.
const components: [string, ReactElement][] = [
  ["Button", <Button key="button">Save</Button>],
  ["Calendar", <Calendar key="calendar" mode="single" />],
  ["Checkbox", <Checkbox key="checkbox" />],
  [
    "Menubar",
    <Menubar key="menubar">
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
      </MenubarMenu>
    </Menubar>,
  ],
  [
    "NumberField",
    <NumberField key="number-field" animated={false}>
      <NumberFieldGroup>
        <NumberFieldDecrement />
        <NumberFieldInput />
        <NumberFieldIncrement />
      </NumberFieldGroup>
    </NumberField>,
  ],
  [
    "RadioGroup",
    <RadioGroup key="radio-group">
      <RadioGroupItem value="one" />
    </RadioGroup>,
  ],
  [
    "SegmentedControl",
    <SegmentedControl key="segmented" render={<RadioGroupPrimitive />}>
      <SegmentedControlItem>One</SegmentedControlItem>
    </SegmentedControl>,
  ],
  [
    "Select",
    <Select key="select">
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
    </Select>,
  ],
  ["Slider", <Slider key="slider" defaultValue={[20, 80]} />],
  ["Switch", <Switch key="switch" />],
  [
    "Tabs",
    <Tabs key="tabs" defaultValue="one">
      <TabsList>
        <TabsTrigger value="one">One</TabsTrigger>
      </TabsList>
    </Tabs>,
  ],
  ["Toggle", <Toggle key="toggle">Bold</Toggle>],
];

describe("merged touch-target class names", () => {
  it.each(components)("%s keeps ::after for the hit area", (_name, element) => {
    const { baseElement } = render(element);

    const classNames = Array.from(
      baseElement.querySelectorAll("[class]"),
      (node) => node.getAttribute("class") ?? ""
    );

    // Without this the check could pass on a component that rendered nothing.
    expect(classNames.join(" ")).toContain("touch-target");
    expect(classNames.flatMap(touchTargetViolations)).toStrictEqual([]);
  });
});
