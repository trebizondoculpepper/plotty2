import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
} from "react";
import { Popover } from "react-aria-components/Popover";
import type { Color } from "../model/story.ts";
import styles from "./ColorPicker.module.css";
import { Palette, type PaletteProps } from "./Palette.tsx";
import menu from "./SceneMenu.module.css";
import { Tip } from "./Tip.tsx";

/** How a button that opens the colours looks, and what it is called. */
export interface PickerButton {
  /** Left out where the words in it are enough. */
  readonly label?: string;
  /** It has only a sign, so that it needs a tip. */
  readonly isSign?: boolean;
  /** See `Tip`. */
  readonly more?: string | undefined;
  readonly className?: string;
  readonly children: ReactNode;
}

interface ColorPickerProps extends PickerButton {
  /** What is coloured, such as "Colour of Ash". It is asked for only while the picker is open, like the palette. */
  readonly name: () => string;
  readonly palette: () => Omit<PaletteProps, "heading" | "onPick">;
  readonly onPick: (color: Color | null) => void;
  /** Says whether it can open now. */
  readonly onPress?: () => boolean;
  /** Is there as long as the picker is open. */
  readonly whileOpen?: ReactNode;
  /** What gets the focus after a press with the pointer, where that isn't the button. */
  readonly focusAfterPointer?: () => HTMLElement;
}

const stop = (event: SyntheticEvent) => event.stopPropagation();

/** A button with the colours beside it. Choosing one colours at once, and closes them. */
export function ColorPicker(props: ColorPickerProps) {
  const {
    label,
    isSign = false,
    more,
    className,
    children,
    onPress,
    whileOpen,
    focusAfterPointer,
  } = props;
  const button = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState<{
    readonly withKeys: boolean;
    /** The dialog that the button is in. Nothing outside an open one can be used. */
    readonly dialog: HTMLElement | undefined;
  } | null>(null);
  /** The focus comes back a moment after closing, and what hides without it has to wait. */
  const [isReturning, setIsReturning] = useState(false);
  const opener = (
    <button
      ref={button}
      type="button"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={opened !== null}
      data-picking={opened !== null || isReturning}
      className={className}
      onClick={({ currentTarget, detail }) => {
        if (onPress && !onPress()) return;
        const dialog = currentTarget.closest("dialog") ?? undefined;
        setOpened({ withKeys: detail === 0, dialog });
      }}
    >
      {children}
    </button>
  );
  return (
    <>
      {isSign ? <Tip more={more}>{opener}</Tip> : opener}
      {opened && whileOpen}
      {opened && (
        <Picker
          {...props}
          trigger={button}
          dialog={opened.dialog}
          focusAfter={() => {
            setIsReturning(false);
            return focusAfterPointer && !opened.withKeys ? focusAfterPointer() : button.current;
          }}
          onClose={() => {
            setIsReturning(true);
            setOpened(null);
          }}
        />
      )}
    </>
  );
}

interface PickerProps extends Pick<ColorPickerProps, "name" | "palette" | "onPick"> {
  readonly trigger: RefObject<HTMLButtonElement | null>;
  readonly dialog: HTMLElement | undefined;
  readonly focusAfter: () => HTMLElement | null;
  readonly onClose: () => void;
}

function Picker({ name, palette, onPick, trigger, dialog, focusAfter, onClose }: PickerProps) {
  const words = name();
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- a card or a row that has the button would take a click or a key for its own
    <span
      className={styles.apart}
      onClick={stop}
      onDoubleClick={stop}
      onContextMenu={stop}
      onKeyDown={stop}
      onMouseDown={stop}
      onPointerDown={stop}
    >
      <Popover
        isOpen
        onOpenChange={(isOpen) => {
          if (!isOpen) onClose();
        }}
        triggerRef={trigger}
        restoreFocus={focusAfter}
        UNSTABLE_portalContainer={dialog}
        aria-label={words}
        className={menu.popover}
      >
        <Content>
          <Palette
            {...palette()}
            heading={words}
            onPick={(color) => {
              onPick(color);
              onClose();
            }}
          />
        </Content>
      </Popover>
    </span>
  );
}

/** Starts on the colour that is on, or else on the choice of none. */
function Content({ children }: { readonly children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const first =
      area.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ??
      area.current?.querySelector("button");
    first?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={area} className={styles.picker}>
      {children}
    </div>
  );
}
