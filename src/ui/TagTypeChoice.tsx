import { useState } from "react";
import { Button } from "react-aria-components/Button";
import { Label } from "react-aria-components/Label";
import { ListBox, ListBoxItem } from "react-aria-components/ListBox";
import { Popover } from "react-aria-components/Popover";
import { Select, SelectValue } from "react-aria-components/Select";
import { Text } from "react-aria-components/Text";
import { TAG_TYPES, tagType, type TagTypeId } from "../model/tagTypes.ts";
import menu from "./SceneMenu.module.css";
import styles from "./TagTypeChoice.module.css";

interface TagTypeChoiceProps {
  readonly type: TagTypeId;
  readonly onChoose: (type: TagTypeId) => void;
}

/** The type of a tag, and a list that says of each type what it means. */
export function TagTypeChoice({ type, onChoose }: TagTypeChoiceProps) {
  /** The dialog that the button is in. Nothing outside an open one can be used. */
  const [dialog, setDialog] = useState<HTMLElement | undefined>();
  const { name, icon, description } = tagType(type);
  return (
    <Select
      ref={(field) => setDialog(field?.closest("dialog") ?? undefined)}
      className={styles.field}
      value={type}
      onChange={(chosen) => {
        const found = TAG_TYPES.find(({ id }) => id === chosen);
        if (found) onChoose(found.id);
      }}
    >
      <Label>Type</Label>
      <Button className={styles.button}>
        <SelectValue>
          <span aria-hidden="true">{icon} </span>
          {name}
        </SelectValue>
        <span aria-hidden="true"> ▾</span>
      </Button>
      <Text slot="description" className={styles.quiet}>
        {description}
      </Text>
      <Popover
        UNSTABLE_portalContainer={dialog}
        placement="bottom start"
        className={`${menu.popover} ${styles.popover}`}
      >
        <ListBox items={TAG_TYPES} className={styles.list}>
          {(each) => (
            <ListBoxItem id={each.id} textValue={each.name} className={styles.item}>
              <Text slot="label">
                <span aria-hidden="true">{each.id === type ? "✓" : each.icon} </span>
                {each.name}
              </Text>
              <Text slot="description" className={styles.about}>
                {each.description} <i>For example: {each.example}</i>
              </Text>
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </Select>
  );
}
