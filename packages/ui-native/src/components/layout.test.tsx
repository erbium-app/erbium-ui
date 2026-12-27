import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen, within } from "@testing-library/react-native";
import { Linking } from "react-native";

import { renderApp, styleOf, wait } from "#test/render";

import { Alert, AlertAction, AlertDescription, AlertTitle } from "./alert";
import { AspectRatio } from "./aspect-ratio";
import {
  Attachment,
  AttachmentContent,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
} from "./attachment";
import { Avatar, AvatarFallback, AvatarGroup } from "./avatar";
import { Badge } from "./badge";
import { Bubble, BubbleContent } from "./bubble";
import { Button } from "./button";
import { ButtonGroup } from "./button-group";
import { Card, CardAction, CardFooter, CardHeader, CardTitle } from "./card";
import { Chip, ChipIndicator, ChipLabel, ChipRemove } from "./chip";
import { Control } from "./control";
import { Empty, EmptyTitle } from "./empty";
import { Icon } from "./icon";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./input-group";
import { Item, ItemContent, ItemTitle } from "./item";
import { Link } from "./link";
import { LogoLoader } from "./logo-loader";
import { Marker, MarkerContent } from "./marker";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageAvatar,
  MessageContent,
} from "./message";
import { Meter, MeterLabel, MeterRing } from "./meter";
import { Progress, ProgressLabel } from "./progress";
import { Skeleton } from "./skeleton";
import {
  Steps,
  StepsContent,
  StepsItem,
  StepsMarker,
  StepsTitle,
} from "./steps";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
import { Text } from "./text";
import { Toolbar, ToolbarButton } from "./toolbar";

const hidden = { includeHiddenElements: true };

describe("Alert", () => {
  it("takes its tone, and puts the action beside the text", async () => {
    await renderApp(
      <Alert testID="alert" variant="warning">
        <AlertTitle>Storage is almost full</AlertTitle>
        <AlertDescription>2 GB left.</AlertDescription>
        <AlertAction testID="action">
          <Button size="sm">Upgrade</Button>
        </AlertAction>
      </Alert>
    );

    const alert = screen.getByTestId("alert");
    const title = screen.getByText("Storage is almost full");

    expect(screen.getByTestId("action").parent).toBe(alert);
    expect(title.parent).not.toBe(alert);
    expect(styleOf(title).color).toMatch(/^#/u);
  });
});

describe("AspectRatio", () => {
  it("keeps its ratio beside a style", async () => {
    await renderApp(
      <AspectRatio ratio={2} style={{ margin: 4 }} testID="box" />
    );

    expect(styleOf(screen.getByTestId("box"))).toMatchObject({
      aspectRatio: 2,
      margin: 4,
    });
  });
});

describe("Attachment", () => {
  const remove = (
    <AttachmentRemove onPress={jest.fn<(...args: unknown[]) => void>()} />
  );

  it("is a card with content and a square tile without", async () => {
    await renderApp(
      <>
        <Attachment state="uploading" testID="card">
          <AttachmentMedia>
            <Icon name="x" />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>report.pdf</AttachmentTitle>
          </AttachmentContent>
          {remove}
        </Attachment>
        <Attachment testID="tile">
          <AttachmentMedia />
        </Attachment>
      </>
    );

    expect(styleOf(screen.getByTestId("card")).minWidth).toBe(160);
    expect(styleOf(screen.getByTestId("tile"))).toMatchObject({
      height: 56,
      width: 56,
    });
    expect(screen.getByText("report.pdf").props.ellipsizeMode).toBe("middle");
    expect(screen.getByRole("button", { name: "Remove" })).toBeTruthy();
  });
});

describe("Avatar", () => {
  it("overlaps in a group", async () => {
    await renderApp(
      <AvatarGroup>
        <Avatar size="lg" testID="first">
          <AvatarFallback>AN</AvatarFallback>
        </Avatar>
        <Avatar testID="second">
          <AvatarFallback>BK</AvatarFallback>
        </Avatar>
      </AvatarGroup>
    );

    expect(styleOf(screen.getByTestId("first")).width).toBe(40);
    expect(
      styleOf(screen.getByTestId("first").parent!).marginStart
    ).toBeUndefined();
    expect(styleOf(screen.getByTestId("second").parent!).marginStart).toBe(-8);
  });
});

describe("Badge", () => {
  it("shows its status icon, or a spinner while loading", async () => {
    await renderApp(
      <Badge statusIcon testID="badge" variant="success">
        Paid
      </Badge>
    );

    expect(styleOf(screen.getByText("Paid")).color).toMatch(/^#/u);
    expect(screen.getByTestId("badge").children).toHaveLength(2);
  });
});

describe("ButtonGroup", () => {
  it("sizes its buttons and squares the joined corners", async () => {
    await renderApp(
      <ButtonGroup size="sm">
        <Button variant="outline">Cut</Button>
        <Button variant="outline">Copy</Button>
      </ButtonGroup>
    );

    const cut = styleOf(screen.getByRole("button", { name: "Cut" }));

    expect(cut).toMatchObject({ borderEndEndRadius: 0, minHeight: 28 });
  });
});

describe("Card", () => {
  it("puts the action beside the title and lets the footer meet the edge", async () => {
    await renderApp(
      <Card testID="card">
        <CardHeader testID="header">
          <CardTitle>Plan</CardTitle>
          <CardAction testID="action">
            <Button>Change</Button>
          </CardAction>
        </CardHeader>
        <CardFooter>Renews in May</CardFooter>
      </Card>
    );

    expect(styleOf(screen.getByTestId("card")).paddingBottom).toBe(0);
    expect(screen.getByTestId("action").parent).toBe(
      screen.getByTestId("header")
    );
    expect(screen.getByText("Renews in May")).toBeTruthy();
  });
});

describe("Chip", () => {
  it("names its remove button after its label", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <Chip>
        <ChipIndicator testID="dot" />
        <ChipLabel>Design</ChipLabel>
        <ChipRemove onPress={onPress} />
      </Chip>
    );

    await fireEvent.press(
      screen.getByRole("button", { name: "Remove Design" })
    );

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(styleOf(screen.getByTestId("dot")).backgroundColor).toBe(
      styleOf(screen.getByText("Design")).color
    );
  });
});

describe("Control", () => {
  it("names each control by its row", async () => {
    const onCheckedChange = jest.fn<(...args: unknown[]) => void>();
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <Control.Section title="Appearance">
        <Control.Switch label="Dark mode" onCheckedChange={onCheckedChange} />
        <Control.Text defaultValue="Erbium" label="Name" />
        <Control.Number defaultValue={40} label="Opacity" />
        <Control.Segmented
          defaultValue="s"
          label="Size"
          onValueChange={onValueChange}
          options={[
            { label: "Small", value: "s" },
            { label: "Large", value: "l" },
          ]}
        />
        <Control.Select
          label="Font"
          options={[{ label: "Sans", value: "sans" }]}
          placeholder="Pick"
        />
      </Control.Section>
    );

    await fireEvent.press(screen.getByRole("switch", { name: "Dark mode" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Large" }));

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(onValueChange).toHaveBeenCalledWith("l");
    expect(screen.getByLabelText("Name").props.value).toBe("Erbium");
    expect(screen.getByRole("slider", { name: "Opacity" })).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Font"));
    await fireEvent.press(screen.getByRole("option", { name: "Sans" }));

    expect(
      within(screen.getByLabelText("Font")).getByText("Sans")
    ).toBeTruthy();
  });
});

describe("Empty", () => {
  it("heads its message", async () => {
    await renderApp(
      <Empty>
        <EmptyTitle>No files yet</EmptyTitle>
      </Empty>
    );

    expect(screen.getByRole("heading", { name: "No files yet" })).toBeTruthy();
  });
});

describe("InputGroup", () => {
  it("draws the surface once, around the input", async () => {
    await renderApp(
      <InputGroup testID="group">
        <InputGroupAddon>https://</InputGroupAddon>
        <InputGroupInput testID="input" />
      </InputGroup>
    );

    expect(styleOf(screen.getByTestId("group")).boxShadow).toBeDefined();
    expect(styleOf(screen.getByTestId("input")).boxShadow).toBeUndefined();
    expect(screen.getByText("https://")).toBeTruthy();
  });
});

describe("Item", () => {
  it("is a button only when it does something", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <>
        <Item>
          <ItemContent>
            <ItemTitle>Still</ItemTitle>
          </ItemContent>
        </Item>
        <Item aria-label="Open" onPress={onPress}>
          <ItemContent>
            <ItemTitle>Open</ItemTitle>
          </ItemContent>
        </Item>
      </>
    );

    expect(screen.getAllByRole("button")).toHaveLength(1);

    await fireEvent.press(screen.getByRole("button"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("Link", () => {
  it("opens a URL, unless the app navigates", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue();
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <>
        <Link href="https://example.com">Site</Link>
        <Link href="/settings" onPress={onPress}>
          Settings
        </Link>
      </>
    );

    await fireEvent.press(screen.getByRole("link", { name: "Site" }));
    await fireEvent.press(screen.getByRole("link", { name: "Settings" }));

    expect(openURL.mock.calls).toEqual([["https://example.com"]]);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("LogoLoader", () => {
  it("resolves once its work is done, however short", async () => {
    const onResolved = jest.fn<(...args: unknown[]) => void>();

    const mark = (loading: boolean) => (
      <LogoLoader
        delay={500}
        label="Loading"
        loading={loading}
        onResolved={onResolved}
      />
    );

    const { rerender } = await renderApp(mark(true));

    expect(screen.getByRole("img", { name: "Loading" })).toBeTruthy();

    await rerender(mark(false));
    await wait(1000);

    expect(onResolved).toHaveBeenCalledTimes(1);
  });
});

describe("Message", () => {
  const target = { agentId: "build", hostId: "host", revision: 1 } as const;

  const turn = {
    sessionId: "session",
    id: "turn",
    attemptId: "attempt",
    commandId: "command",
    target,
  };

  const view = (state: "working" | "finished") => ({
    sessionId: "session",
    seq: 1,
    state,
    turn,
    turns: [turn],
    items: [],
    questions: [],
    messages: [],
    usage: [],
    children: [],
    nativeChildren: [],
    handoffs: [],
  });

  const message = (
    state: "working" | "finished",
    row?: {
      attemptId: string;
      itemId: string;
      kind: "Text";
      status: "streaming" | "completed";
      item?: { _tag: "Text"; id: string; text: string };
    }
  ) => (
    <Message align="end">
      <MessageAvatar testID="avatar">AN</MessageAvatar>
      <MessageContent>
        <Bubble testID="bubble">
          <BubbleContent>Hello</BubbleContent>
        </Bubble>
        <MessageActions row={row} view={view(state)} testID="actions">
          <MessageAction label="Copy">
            <Icon name="x" />
          </MessageAction>
        </MessageActions>
      </MessageContent>
    </Message>
  );

  it("raises the avatar over the footer, and keeps its place while the reply is open", async () => {
    await renderApp(
      message("working", {
        attemptId: "attempt",
        itemId: "text",
        kind: "Text",
        status: "streaming",
      })
    );

    expect(styleOf(screen.getByTestId("avatar")).marginBottom).toBe(48);
    expect(styleOf(screen.getByTestId("bubble")).alignSelf).toBe("flex-end");
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
    expect(styleOf(screen.getByTestId("actions", hidden)).opacity).toBe(0);

    await screen.unmount();
    await renderApp(
      message("finished", {
        attemptId: "attempt",
        itemId: "text",
        kind: "Text",
        status: "completed",
        item: { _tag: "Text", id: "text", text: "Hello" },
      })
    );

    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
  });

  it("keeps Copy on settled text while the turn can still change", async () => {
    await renderApp(
      message("working", {
        attemptId: "attempt",
        itemId: "text",
        kind: "Text",
        status: "completed",
        item: { _tag: "Text", id: "text", text: "Hello" },
      })
    );

    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
  });
});

describe("Marker", () => {
  it("shows its text", async () => {
    await renderApp(
      <Marker variant="separator">
        <MarkerContent>Today</MarkerContent>
      </Marker>
    );

    expect(styleOf(screen.getByText("Today")).textAlign).toBe("center");
  });
});

describe("Meter and Progress", () => {
  it("reads as a named amount", async () => {
    await renderApp(
      <>
        <Meter max={10} value={4}>
          <MeterLabel>Storage</MeterLabel>
          <MeterRing />
        </Meter>
        <Progress value={null}>
          <ProgressLabel>Uploading</ProgressLabel>
        </Progress>
      </>
    );

    expect(
      screen.getByRole("meter", { name: "Storage" }).props.accessibilityValue
    ).toMatchObject({ text: "40%" });
    expect(screen.getByRole("progressbar", { name: "Uploading" })).toBeBusy();
  });
});

describe("Skeleton", () => {
  it("hides its sample, then gives way to the content", async () => {
    const card = (loading: boolean) => (
      <Skeleton loading={loading}>
        <Text>Ada Lovelace</Text>
      </Skeleton>
    );

    await renderApp(card(true));

    expect(screen.queryByText("Ada Lovelace")).toBeNull();
    expect(screen.getByText("Ada Lovelace", hidden)).toBeTruthy();

    await screen.unmount();
    await renderApp(card(false));

    expect(screen.getByText("Ada Lovelace")).toBeTruthy();
  });
});

describe("Steps", () => {
  it("numbers its steps and marks the finished ones", async () => {
    await renderApp(
      <Steps>
        {(["complete", "current", "upcoming"] as const).map((status) => (
          <StepsItem key={status} status={status}>
            <StepsMarker />
            <StepsContent>
              <StepsTitle>{status}</StepsTitle>
            </StepsContent>
          </StepsItem>
        ))}
      </Steps>
    );

    expect(screen.queryByText("1")).toBeNull();
    expect(screen.getByLabelText("Completed")).toBeTruthy();
    expect(styleOf(screen.getByText("2")).color).toBe("#ffffff");
    expect(screen.getByText("3")).toBeTruthy();
  });
});

describe("Table", () => {
  it("has the roles of a table", async () => {
    await renderApp(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-32" testID="head">
              Name
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow selected testID="row">
            <TableCell className="w-32" testID="cell">
              Ada
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    expect(screen.getByTestId("head").props.role).toBe("columnheader");
    expect(screen.getByTestId("cell").props.role).toBe("cell");
    expect(styleOf(screen.getByTestId("head")).width).toBe(128);
    expect(styleOf(screen.getByTestId("cell")).width).toBe(128);
    expect(styleOf(screen.getByTestId("row")).backgroundColor).toBeDefined();
  });
});

describe("Toolbar", () => {
  it("turns its buttons off together", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <Toolbar aria-label="Format" disabled size="sm">
        <ToolbarButton onPress={onPress}>Bold</ToolbarButton>
      </Toolbar>
    );

    const bold = screen.getByRole("button", { name: "Bold" });
    await fireEvent.press(bold);

    expect(bold).toBeDisabled();
    expect(styleOf(bold).minHeight).toBe(28);
    expect(onPress).not.toHaveBeenCalled();
  });
});
