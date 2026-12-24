import { jest } from "@jest/globals";
import { act, render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { BackHandler } from "react-native";

import { PortalProvider } from "#portal/index";

/** Runs the frame between an overlay closing and its content going. */
const flushFrame = async () => {
  await act(async () => {
    jest.advanceTimersByTime(20);
    await Promise.resolve();
  });
};

const renderInPortal = async (element: ReactElement) => {
  const result = await render(<PortalProvider>{element}</PortalProvider>);

  return {
    ...result,
    rerenderInPortal: async (next: ReactElement) => {
      await result.rerender(<PortalProvider>{next}</PortalProvider>);
    },
  };
};

/**
 * Records the back button's listeners. `press` asks them the way Android does: newest first, until
 * one says it handled the press. It returns whether any did.
 */
const mockBackButton = () => {
  const listeners: Parameters<typeof BackHandler.addEventListener>[1][] = [];

  jest
    .spyOn(BackHandler, "addEventListener")
    .mockImplementation((_event, listener) => {
      listeners.push(listener);

      return {
        remove: () => {
          listeners.splice(listeners.indexOf(listener), 1);
        },
      };
    });

  return {
    listeners,
    press: async () => {
      let handled = false;

      await act(async () => {
        handled = listeners
          .toReversed()
          .some((listener) => listener({ timeStamp: 0 } as never) === true);
        await Promise.resolve();
      });

      return handled;
    },
  };
};

export { flushFrame, mockBackButton, renderInPortal };
