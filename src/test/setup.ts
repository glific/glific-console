import "@/index.css";
import "@/lib/i18n";
import { cleanup, configure } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { worker } from "./msw";

// A page's first load waits for its lazy chunk and mock data, which takes over the 1s default on a busy machine or CI.
configure({ asyncUtilTimeout: 5000 });

// Enter/exit animations make axe measure half-faded colours and slow tests down.
const noMotion = document.createElement("style");
noMotion.textContent = "*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important}";
document.head.append(noMotion);

beforeAll(() => worker.start({ onUnhandledFrame: "error", quiet: true }));
afterEach(() => {
  cleanup();
  localStorage.clear();
  worker.resetHandlers();
});
afterAll(() => worker.stop());
