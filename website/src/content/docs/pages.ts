import type { ComponentType } from "react";

import type { Locale } from "../types";
import { pages as en } from "./en/pages";
import { pages as id } from "./id/pages";
import type { DocSlug } from "./routes";

/** The body of every docs page in every language. Server only: it pulls in every page module. */
export const docBodies: Record<Locale, Record<DocSlug, ComponentType>> = { en, id };
