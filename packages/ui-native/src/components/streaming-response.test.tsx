import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp } from "#test/render";

import {
  StreamingResponse,
  StreamingResponseContent,
} from "./streaming-response";

describe("StreamingResponse", () => {
  it("waits, then closes what is still open while text arrives", async () => {
    await renderApp(<StreamingResponse status={{ type: "busy" }} />);

    expect(screen.getByText("Thinking…")).toBeTruthy();

    await screen.rerender(
      <StreamingResponse status={{ type: "busy" }} text="A **bold wo" />
    );

    expect(screen.queryByText("Thinking…")).toBeNull();
    expect(screen.getByText("bold wo")).toBeTruthy();
  });

  it("hands links and code to the app", async () => {
    const onLinkPress = jest.fn<(href: string) => void>();
    const onCopyCode = jest.fn<(code: string) => undefined>();

    await renderApp(
      <StreamingResponse
        text={"[Docs](https://erbium.app)\n\n```sh\nbun run deploy\n```"}
      >
        <StreamingResponseContent
          onCopyCode={onCopyCode}
          onLinkPress={onLinkPress}
        />
      </StreamingResponse>
    );
    await fireEvent.press(screen.getByRole("link", { name: "Docs" }));
    await fireEvent.press(screen.getByRole("button", { name: "Copy code" }));

    expect(onLinkPress).toHaveBeenCalledWith("https://erbium.app");
    expect(onCopyCode).toHaveBeenCalledWith("bun run deploy");
  });

  it("does not load a remote image or follow an unsafe link", async () => {
    await renderApp(
      <StreamingResponse
        text={
          "![Chart](https://evil.example/?data=1)\n\n[Run](javascript:alert)"
        }
      />
    );

    expect(JSON.stringify(screen.toJSON())).not.toMatch(/evil|javascript/u);
  });
});
