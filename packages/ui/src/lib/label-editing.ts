import * as React from "react";

/*
 * Whether a label is being edited, shared by the label and what starts it: a menu's
 * `MenuRenameItem`, a double click or a key on the row. It is apart from both, so a menu does not
 * bring the field with it.
 */

interface LabelEditing {
  disabled: boolean;
  editing: boolean;
  setEditing: (editing: boolean) => void;
}

const LabelEditingContext = React.createContext<LabelEditing | null>(null);

const useLabelEditing = (part: string) => {
  const context = React.use(LabelEditingContext);

  if (context === null) {
    throw new Error(`${part} must be used within an EditableLabelGroup.`);
  }

  return context;
};

export { LabelEditingContext, useLabelEditing };
