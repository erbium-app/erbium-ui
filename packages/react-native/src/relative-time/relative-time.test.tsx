import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { act, render, screen } from "@testing-library/react-native";

import { RelativeTime } from "./index";

const now = Date.parse("2026-11-28T12:00:00Z");
const minute = 60_000;

describe("RelativeTime", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("keeps itself current", async () => {
    await render(
      <RelativeTime.Root date={now - 2 * minute} locale="en" testID="time" />
    );

    expect(screen.getByTestId("time")).toHaveTextContent("2 minutes ago");

    await act(async () => {
      await jest.advanceTimersByTimeAsync(minute);
    });

    expect(screen.getByTestId("time")).toHaveTextContent("3 minutes ago");
  });

  it("shares settings, and writes the exact moment and its zone", async () => {
    await render(
      <RelativeTime.Provider date={now} locale="fa-IR" timeZone="Asia/Tehran">
        <RelativeTime.Root testID="live">
          {({ direction, tense }) => `${direction} ${tense}`}
        </RelativeTime.Root>
        <RelativeTime.Absolute
          dateFormat={{ dateStyle: "medium" }}
          testID="exact"
        />
        <RelativeTime.TimeZoneName locale="en" testID="zone" />
      </RelativeTime.Provider>
    );

    expect(screen.getByTestId("live")).toHaveTextContent("rtl present");
    expect(screen.getByTestId("exact")).toHaveTextContent("۷ آذر ۱۴۰۵");
    expect(screen.getByTestId("zone")).toHaveTextContent("GMT+3:30");
  });

  it("renders nothing without a date", async () => {
    await render(<RelativeTime.Root date="soon" />);

    expect(screen.toJSON()).toBeNull();
  });
});
