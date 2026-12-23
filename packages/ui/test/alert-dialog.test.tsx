import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "#components/alert-dialog";
import { Button } from "#components/button";

const settle = async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

const ConfirmDelete = ({ remove }: { remove: () => Promise<void> }) => {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) {
          setMessage("");
          setOpen(next);
        }
      }}
    >
      <AlertDialogTrigger render={<Button />}>Delete draft</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Delete draft?</AlertDialogTitle>
        {message && <p>{message}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            onStateChange={(state) => {
              setPending(state === "loading");
            }}
            onActionError={() => {
              setMessage("Not deleted");
            }}
            onClick={async () => {
              setMessage("");
              await remove();
              setOpen(false);
            }}
          >
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

describe("AlertDialog async confirmation", () => {
  it("stays open while pending, keeps a failure inside and closes after a retry", async () => {
    const remove = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce();

    render(<ConfirmDelete remove={remove} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete draft" }));
    const dialog = await screen.findByRole("alertdialog");
    const action = screen.getByRole("button", { name: "Delete" });

    fireEvent.click(action);
    fireEvent.keyDown(dialog, { key: "Escape" });
    const openWhilePending = screen.queryByRole("alertdialog") !== null;
    await settle();

    expect(openWhilePending).toBeTruthy();
    expect(screen.getByText("Not deleted")).toBeTruthy();
    expect(action.dataset.buttonState).toBe("error");

    fireEvent.click(action);
    await settle();

    expect(remove).toHaveBeenCalledTimes(2);

    await vi.waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
  });
});
