import { Avatar, AvatarFallback } from "@erbium/ui-native/components/avatar";
import { Bubble, BubbleContent } from "@erbium/ui-native/components/bubble";
import { Icon } from "@erbium/ui-native/components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@erbium/ui-native/components/input-group";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageGroup,
} from "@erbium/ui-native/components/message";
import { Spinner } from "@erbium/ui-native/components/spinner";
import * as React from "react";
import { ScrollView, View } from "react-native";

interface Turn {
  from: "guide" | "traveller";
  id: number;
  text: string;
}

const opening: readonly Turn[] = [
  { from: "traveller", id: 0, text: "How long is the flight to Lisbon?" },
  { from: "guide", id: 1, text: "About three hours from Berlin." },
  { from: "traveller", id: 2, text: "And the train into town?" },
  { from: "guide", id: 3, text: "Twenty minutes, on the red line." },
];

const GuideAvatar = () => (
  <MessageAvatar>
    <Avatar>
      <AvatarFallback>
        <Icon name="globe" />
      </AvatarFallback>
    </Avatar>
  </MessageAvatar>
);

/** Asks a travel guide, who answers after a moment. */
const Conversation = () => {
  const [turns, setTurns] = React.useState(opening);
  const [draft, setDraft] = React.useState("");
  const list = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const isWaiting = turns.at(-1)?.from === "traveller";

  const say = React.useCallback((from: Turn["from"], text: string) => {
    setTurns((current) => [...current, { from, id: current.length, text }]);
  }, []);

  React.useEffect(() => {
    if (!isWaiting) {
      return;
    }

    const timer = setTimeout(() => {
      say("guide", "Let me look that up for you.");
    }, 1200);

    return () => {
      clearTimeout(timer);
    };
  }, [isWaiting, say]);

  const send = () => {
    const text = draft.trim();

    if (text !== "" && !isWaiting) {
      say("traveller", text);
      setDraft("");
    }
  };

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow justify-end p-4"
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          list.current?.scrollToEnd({ animated: true });
        }}
        ref={list}
      >
        <MessageGroup className="gap-group">
          {turns.map(({ from, id, text }) => (
            <Message align={from === "traveller" ? "end" : "start"} key={id}>
              {from === "guide" ? <GuideAvatar /> : null}
              <MessageContent>
                <Bubble variant={from === "guide" ? "muted" : "default"}>
                  <BubbleContent>{text}</BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>
          ))}
          {isWaiting ? (
            <Message>
              <GuideAvatar />
              <MessageContent className="justify-center">
                <Spinner aria-label="Waiting for a reply" />
              </MessageContent>
            </Message>
          ) : null}
        </MessageGroup>
      </ScrollView>
      <View className="p-4">
        <InputGroup>
          <InputGroupInput
            aria-label="Message"
            onChangeText={setDraft}
            onSubmitEditing={send}
            placeholder="Ask about your trip"
            returnKeyType="send"
            submitBehavior="submit"
            value={draft}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              aria-label="Send"
              disabled={draft.trim() === "" || isWaiting}
              onPress={send}
              size="icon-xs"
              variant="default"
            >
              <Icon name="arrow-up" />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </View>
    </View>
  );
};

export default Conversation;
