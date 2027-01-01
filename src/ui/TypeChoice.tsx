import { useState } from "react";
import { Button } from "react-aria-components/Button";
import { Label } from "react-aria-components/Label";
import { ListBox, ListBoxItem } from "react-aria-components/ListBox";
import { Popover } from "react-aria-components/Popover";
import { Select, SelectValue } from "react-aria-components/Select";
import { Text } from "react-aria-components/Text";
import { tagType, type TagTypeId } from "../model/tagTypes.ts";
import menu from "./SceneMenu.module.css";
import styles from "./TypeChoice.module.css";

interface TypeChoiceProps<Id extends TagTypeId> {
  readonly label: string;
  readonly types: readonly Id[];
  readonly type: Id;
  readonly onChoose: (type: Id) => void;
  /** For where there is no room to say what the chosen one means. The list says it. */
  readonly isShort?: boolean;
}

/** The type of a tag or an idea, and a list that says of each type what it means. */
export function TypeChoice<Id extends TagTypeId>(props: TypeChoiceProps<Id>) {
  const { label, types, type, onChoose, isShort = false } = props;
  /** The dialog that the button is in. Nothing outside an open one can be used. */
  const [dialog, setDialog] = useState<HTMLElement | undefined>();
  const { name, icon, description } = tagType(type);
  return (
    <Select
      ref={(field) => setDialog(field?.closest("dialog") ?? undefined)}
      className={isShort ? styles.short : styles.field}
      value={type}
      onChange={(chosen) => {
        const found = types.find((id) => id === chosen);
        if (found) onChoose(found);
      }}
    >
      <Label>{label}</Label>
      <Button className={styles.button}>
        <SelectValue>
          <span aria-hidden="true">{icon} </span>
          {name}
        </SelectValue>
        <span aria-hidden="true"> ▾</span>
      </Button>
      {!isShort && (
        <Text slot="description" className={styles.quiet}>
          {description}
        </Text>
      )}
      <Popover
        UNSTABLE_portalContainer={dialog}
        placement="bottom start"
        className={`${menu.popover} ${styles.popover}`}
      >
        <ListBox items={types.map((id) => tagType(id))} className={styles.list}>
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
