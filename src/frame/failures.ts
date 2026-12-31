import { createContext } from "react";
import type { Details } from "../storage/saves.ts";

/** Takes the name of a part of the page that couldn't be shown, and what helps to find out why. */
export const FailureContext = createContext<(name: string, details: Details) => void>(() => {});
