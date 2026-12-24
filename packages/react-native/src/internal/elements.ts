import type * as React from "react";
import type { Text, TextInput, View } from "react-native";

/*
 * What a ref to each element holds. React Native 0.88 made these components functions, so the
 * component's name is no longer the type of its instance; this reads right before and after that.
 */
type ViewElement = React.ComponentRef<typeof View>;

type TextElement = React.ComponentRef<typeof Text>;

type TextInputElement = React.ComponentRef<typeof TextInput>;

export type { TextElement, TextInputElement, ViewElement };
