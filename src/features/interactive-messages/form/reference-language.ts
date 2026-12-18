import { createContext, useContext } from "react";

/** The default language's name, shown over its text where a translation is written. */
export const ReferenceLanguage = createContext<string>("");

export const useReferenceLanguage = () => useContext(ReferenceLanguage);
