import { createDialog } from "#dialog/index";

/**
 * A dialog that waits for an answer: a press outside does not close it. The back button and the
 * escape gesture do, and count as declining.
 */
const AlertDialog = createDialog("AlertDialog", "alertdialog");

export { AlertDialog };

export type {
  DialogBackdropProps as AlertDialogBackdropProps,
  DialogChangeDetails as AlertDialogChangeDetails,
  DialogCloseProps as AlertDialogCloseProps,
  DialogDescriptionProps as AlertDialogDescriptionProps,
  DialogPopupProps as AlertDialogPopupProps,
  DialogPortalProps as AlertDialogPortalProps,
  DialogRootProps as AlertDialogRootProps,
  DialogTitleProps as AlertDialogTitleProps,
  DialogTriggerProps as AlertDialogTriggerProps,
  DialogViewportProps as AlertDialogViewportProps,
} from "#dialog/index";
