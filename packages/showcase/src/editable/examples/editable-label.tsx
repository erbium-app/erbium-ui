import { Button } from "@erbium/ui/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@erbium/ui/components/card";
import {
  EditableLabel,
  EditableLabelGroup,
} from "@erbium/ui/components/editable";
import { Icon } from "@erbium/ui/components/icon";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@erbium/ui/components/item";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuList,
  MenuRenameItem,
  MenuSeparator,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import { useState } from "react";

export default function EditableLabelExample() {
  const [report, setReport] = useState("Quarterly revenue");
  const [source, setSource] = useState("Billing events");

  return (
    <EditableLabelGroup>
      <Card className="w-96">
        <CardHeader>
          <CardTitle>
            <EditableLabel
              label="Report name"
              maxLength={80}
              value={report}
              onRename={setReport}
            />
          </CardTitle>
          <CardAction>
            <Menu>
              <MenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Report actions"
                  />
                }
              >
                <Icon name="more-horizontal" />
              </MenuTrigger>
              <MenuContent align="end">
                <MenuList>
                  <MenuRenameItem />
                  <MenuSeparator />
                  <MenuItem variant="error">Delete</MenuItem>
                </MenuList>
              </MenuContent>
            </Menu>
          </CardAction>
        </CardHeader>
        <CardContent>
          <EditableLabelGroup>
            <ItemGroup>
              <Item size="sm">
                <ItemContent>
                  <ItemTitle>
                    <EditableLabel
                      label="Source name"
                      maxLength={80}
                      value={source}
                      onRename={setSource}
                    />
                  </ItemTitle>
                  <ItemDescription>Updated every hour</ItemDescription>
                </ItemContent>
              </Item>
            </ItemGroup>
          </EditableLabelGroup>
        </CardContent>
      </Card>
    </EditableLabelGroup>
  );
}
