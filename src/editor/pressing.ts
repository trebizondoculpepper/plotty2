let isDown = false;

/** The menu of a right click can keep the end of a press to itself, and a key says that it is over. */
export const ENDS = ["pointerup", "pointercancel", "contextmenu", "keydown"] as const;

// From the start, since a press can be what puts the editor on the page. Tests have no window.
if (typeof window !== "undefined") {
  const { dataset } = document.documentElement;
  window.addEventListener(
    "pointerdown",
    ({ target }) => {
      isDown = true;
      // The tools that come with the focus can lie over what is pressed, and let the press through.
      if (target instanceof Element && target.closest("[role=textbox]")) dataset.pressesText = "";
    },
    true,
  );
  const release = () => {
    isDown = false;
    // The click comes after this.
    requestAnimationFrame(() => {
      if (!isDown) delete dataset.pressesText;
    });
  };
  for (const end of ENDS) window.addEventListener(end, release, true);
}

/** Whether a button of the mouse, a pen or a finger is down. What it is on mustn't move then. */
export const isPressed = () => isDown;
