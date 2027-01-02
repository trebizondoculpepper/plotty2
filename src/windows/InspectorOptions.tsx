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
import { MenuFocus } from "../ui/MenuFocus.tsx";
import { Tip } from "../ui/Tip.tsx";
import { TouchWord } from "../ui/TouchWord.tsx";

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

interface Position extends Option {
  readonly isHere: boolean;
  /** Why it can't stand there now. */
  readonly why?: string | null;
}

/** Where it can stand. In a window that has room for only one place, notes can go back to the margin. */
function positionsOf({ dock, onDock, margin }: InspectorPlace, own: string): readonly Position[] {
  // It is gone from here then, and the focus says where it went.
  const inMargin: readonly Position[] = margin
    ? [
        {
          label: "In margin",
          result: null,
          isHere: false,
          why: margin.why,
          run: margin.onReturn,
        },
      ]
    : [];
  if (dock && !dock.onFloat) return inMargin;
  const at = (side: "left" | "right") => ({
    label: `Dock ${side}`,
    result: `${own} is at the ${side} now.`,
    isHere: dock?.side === side,
    run: () => onDock(side),
  });
  const float = {
    label: "Float",
    result: `${own} floats now.`,
    isHere: !dock,
    run: () => dock?.onFloat?.(),
  };
  return [at("left"), at("right"), float, ...inMargin];
}

/** The mark of what is chosen. Without it the words begin at the same place. */
function Tick({ isOn }: { readonly isOn: boolean }) {
  return (
    <span aria-hidden="true" className={styles.tick}>
      {isOn ? "✓" : ""}
    </span>
  );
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
  const positions = positionsOf(place, own);
  const options: readonly Option[] = [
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
            {/* A strip has no room for it. */}
            {strip === null && <TouchWord>Options</TouchWord>}
          </Button>
        </Tip>
        <Popover placement="bottom end" className={`${menu.popover} ${styles.popover}`}>
          <p id={heading} className={styles.title}>
            {title}
          </p>
          <Menu aria-labelledby={heading} className={menu.menu}>
            {positions.length > 0 && (
              <MenuSection
                aria-label="Position"
                selectionMode="single"
                disallowEmptySelection
                shouldCloseOnSelect
                selectedKeys={positions.filter(({ isHere }) => isHere).map(({ label }) => label)}
                className={styles.group}
              >
                {positions.map(({ label, result, isHere, why, run }) => (
                  <MenuItem
                    key={label}
                    id={label}
                    textValue={label}
                    shouldCloseOnSelect={!why}
                    render={(props) =>
                      "href" in props ? (
                        <a {...props}>{props.children}</a>
                      ) : (
                        <div {...props} aria-disabled={why ? true : undefined} />
                      )
                    }
                    className={`${menu.item} ${styles.turn} ${why ? menu.off : ""}`}
                    onAction={() => {
                      if (why) return;
                      if (!isHere) run();
                      if (result !== null) say(result);
                    }}
                  >
                    <Tick isOn={isHere} />
                    {label}
                    {/* Both are its name, which begins with what a voice calls it. */}
                    {why && <span className={styles.about}> {why}</span>}
                  </MenuItem>
                ))}
              </MenuSection>
            )}
            <MenuSection
              aria-label="How it goes along"
              selectionMode="multiple"
              shouldCloseOnSelect
              selectedKeys={turns.filter(({ isOn }) => isOn).map(({ label }) => label)}
              className={styles.group}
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
                  <Tick isOn={isOn} />
                  <Text slot="label">{label}</Text>
                  <Text slot="description" className={styles.about}>
                    {about}
                  </Text>
                </MenuItem>
              ))}
            </MenuSection>
            <MenuSection aria-label="The window" className={styles.group}>
              {options.map(({ label, result, run }) => (
                <MenuItem
                  key={label}
                  className={`${menu.item} ${styles.turn}`}
                  onAction={() => {
                    run();
                    if (result !== null) say(result);
                  }}
                >
                  <Tick isOn={false} />
                  {label}
                </MenuItem>
              ))}
            </MenuSection>
          </Menu>
          <MenuFocus />
        </Popover>
      </MenuTrigger>
      <Said>{said}</Said>
    </>
  );
}
