import { Suspense, useCallback, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { MessagesSquare } from "lucide-react";
import lazyPage from "../lib/lazyPage";
import { VISITOR_PAGES } from "../lib/visitorPages";

// Downloaded only when a visitor opens it.
const AssistantPanel = lazyPage(() => import("./AssistantPanel"));

// Al Bayan's own assistant: the button in the left corner, opposite WhatsApp.
export default function AssistantButton() {
  const { pathname } = useLocation();
  const [opened, setOpened] = useState(false); // stays loaded, so the chat is kept
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => button.current?.focus());
  }, []);
  const shown = VISITOR_PAGES.test(pathname);

  return (
    <>
      {shown && !open && (
        <button
          ref={button}
          type="button"
          onClick={() => { setOpened(true); setOpen(true); }}
          aria-label="Ask the Al Bayan assistant"
          className="print:hidden fixed z-30 left-4 sm:left-6 bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:bottom-6 inline-flex items-center justify-center gap-2.5 w-14 h-14 sm:w-auto sm:px-5 rounded-full bg-indigo-600 text-white text-sm font-bold ring-2 ring-white/80 shadow-xl shadow-black/25 hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 transition"
        >
          <MessagesSquare className="w-6 h-6 flex-shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Ask Al Bayan</span>
        </button>
      )}
      {opened && (
        <Suspense fallback={null}>
          <AssistantPanel open={open && shown} onClose={close} />
        </Suspense>
      )}
    </>
  );
}
