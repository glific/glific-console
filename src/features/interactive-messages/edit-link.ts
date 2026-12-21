/** Where the edit form returns to when it closes, passed as the link's state. */
export interface ReturnTo {
  from?: string;
}

/** The edit form for a message, opened over the list; closing returns to `from`, or the list. */
export const editLink = (messageId: string, from: string, language?: string) => ({
  to: `/interactive-message/${messageId}/edit${language ? `?language=${language}` : ""}`,
  state: { from } satisfies ReturnTo,
});
