import { Badge } from "@erbium/ui-native/components/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardMedia,
  CardTitle,
} from "@erbium/ui-native/components/card";
import { Icon } from "@erbium/ui-native/components/icon";
import type * as React from "react";
import { Pressable, View } from "react-native";

interface SectionCardProps {
  /** Components shown as a picture. They take no touches. */
  children: React.ReactNode;
  count: number;
  description: string;
  onPress: () => void;
  title: string;
}

/** A way into one part of the app. */
const SectionCard = ({
  children,
  count,
  description,
  onPress,
  title,
}: SectionCardProps) => (
  <Pressable
    aria-label={`${title}, ${count}. ${description}`}
    className="active:opacity-80"
    onPress={onPress}
    role="link"
  >
    <Card>
      <CardMedia className="bg-muted">
        <View
          accessibilityElementsHidden
          className="h-44 items-center justify-center gap-group px-panel"
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
        >
          {children}
        </View>
      </CardMedia>
      <CardHeader>
        <CardTitle className="text-title">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction className="flex-row items-center gap-related">
          <Badge variant="secondary">{count}</Badge>
          <Icon
            className="text-muted-foreground rtl:-scale-x-100"
            name="arrow-up-right-01"
          />
        </CardAction>
      </CardHeader>
    </Card>
  </Pressable>
);

export { SectionCard };
