import { graphql } from "msw/graphql";

// Any origin, so the handlers answer whichever backend host the app resolves to.
export const glificApi = graphql.link("*/api");
