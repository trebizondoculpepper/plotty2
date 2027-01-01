import { useId } from "react";
import { Button } from "react-aria-components/Button";
import { Menu, MenuItem, MenuSection, MenuTrigger } from "react-aria-components/Menu";
import { Popover } from "react-aria-components/Popover";
import { Text } from "react-aria-components/Text";
import menu from "../ui/SceneMenu.module.css";
import type { Side } from "../state/inspectors.ts";
import { Said } from "../ui/Said.tsx";
import { useSaid } from "../ui/useSaid.ts";
import type { InspectorPlace } from "./FloatingWindow.tsx";
import styles from "./InspectorOptions.module.css";
import { Tip } from "./Tip.tsx";

interface InspectorOptionsProps {
  readonly place: InspectorPlace;
  /** What the button says that it is of. */
  readonly own: string;
  /** The whole title, which the bar can have cut off. */
  readonly title: string;
  /** See `Tip`. */
  readonly strip: Side | null;
}

interface Option {
  readonly label: string;
  /** What a screen reader is told afterwards. */
  readonly result: string | null;
  readonly run: () => void;
}

/** What moves it from where it is. Only what does something now. */
function movesOf({ dock, onDock }: InspectorPlace, own: string): readonly Option[] {
  const at = (side: string) => `${own} is at the ${side} now.`;
  if (!dock) {
    return (["left", "right"] as const).map((side) => ({
      label: `Dock at the ${side}`,
      result: at(side),
      run: () => onDock(side),
    }));
  }
  const { side, onMove, onFloat } = dock;
  const other = side === "left" ? "right" : "left";
  return [
    ...(onMove ? [{ label: `Move to the ${other}`, result: at(other), run: onMove }] : []),
    ...(onFloat
      ? [{ label: "Float over the page", result: `${own} floats now.`, run: onFloat }]
      : []),
  ];
}

/**
 * The button for all that can be done with an Inspector but closing it. It is the same one wherever
 * the Inspector is, so that the focus comes back to it.
 */
export function InspectorOptions({ place, own, title, strip }: InspectorOptionsProps) {
  const heading = useId();
  const [said, say] = useSaid();
  const { isCollapsed, onCollapse, isKept, onKeep, canFollow, follows, onFollow } = place;
  const { onAnother } = place;
  const name = place.isInspector ? "Inspector options" : "Options";
  const options: readonly Option[] = [
    ...movesOf(place, own),
    isCollapsed
      ? { label: "Expand", result: `${own} is open again.`, run: onCollapse }
      : { label: "Collapse", result: `${own} is collapsed.`, run: onCollapse },
    // The new one takes the focus, and that says what it is.
    ...(onAnother ? [{ label: "Open another Inspector", result: null, run: onAnother }] : []),
  ];
  const turns = [
    {
      label: "Keep across tabs",
      about: "It shows in every view.",
      isOn: isKept,
      turn: onKeep,
    },
    ...(canFollow
      ? [
          {
            label: "Follow selection",
            about: "It goes to what you select.",
            isOn: follows,
            turn: onFollow,
          },
        ]
      : []),
  ];

  return (
    <>
      <MenuTrigger>
        <Tip words={name} strip={strip}>
          <Button
            data-options
            // The guided tour explains what is there.
            data-has-another={onAnother !== null || undefined}
            aria-label={`${name}: ${own}`}
            className={styles.button}
            render={(props) => <button {...props} aria-describedby={undefined} />}
          >
            <span aria-hidden="true">⋮</span>
          </Button>
        </Tip>
        <Popover placement="bottom end" className={`${menu.popover} ${styles.popover}`}>
          <p id={heading} className={styles.title}>
            {title}
          </p>
          <Menu aria-labelledby={heading} className={menu.menu}>
            {options.map(({ label, result, run }) => (
              <MenuItem
                key={label}
                className={menu.item}
                onAction={() => {
                  run();
                  if (result !== null) say(result);
                }}
              >
                {label}
              </MenuItem>
            ))}
            <MenuSection
              aria-label="How it goes along"
              selectionMode="multiple"
              shouldCloseOnSelect
              selectedKeys={turns.filter(({ isOn }) => isOn).map(({ label }) => label)}
              className={styles.turns}
            >
              {turns.map(({ label, about, isOn, turn }) => (
                <MenuItem
                  key={label}
                  id={label}
                  textValue={label}
                  className={`${menu.item} ${styles.turn}`}
                  onAction={() => {
                    turn();
                    say(`“${label}” is ${isOn ? "off" : "on"} for ${own}.`);
                  }}
                >
                  <span aria-hidden="true" className={styles.tick}>
                    {isOn ? "✓" : ""}
                  </span>
                  <Text slot="label">{label}</Text>
                  <Text slot="description" className={styles.about}>
                    {about}
                  </Text>
                </MenuItem>
              ))}
            </MenuSection>
          </Menu>
        </Popover>
      </MenuTrigger>
      <Said>{said}</Said>
    </>
  );
}
