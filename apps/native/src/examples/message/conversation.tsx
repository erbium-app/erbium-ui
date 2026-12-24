import { Avatar, AvatarFallback } from "@erbium/ui-native/components/avatar";
import { Bubble, BubbleContent } from "@erbium/ui-native/components/bubble";
import { Icon } from "@erbium/ui-native/components/icon";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageAvatar,
  MessageContent,
  MessageGroup,
} from "@erbium/ui-native/components/message";

const Example = () => (
  <MessageGroup>
    <Message align="end">
      <MessageContent>
        <Bubble>
          <BubbleContent>How long is the flight?</BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
    <Message>
      <MessageAvatar>
        <Avatar>
          <AvatarFallback>E</AvatarFallback>
        </Avatar>
      </MessageAvatar>
      <MessageContent>
        <Bubble variant="muted">
          <BubbleContent>About three hours.</BubbleContent>
        </Bubble>
        <MessageActions>
          <MessageAction label="Copy">
            <Icon name="copy" />
          </MessageAction>
        </MessageActions>
      </MessageContent>
    </Message>
  </MessageGroup>
);

export default Example;
