import { Link, useLocation } from "react-router";
import { Card } from "@/components/ui/card";
import type { InteractiveMessage, Language } from "../api";
import { editLink } from "../edit-link";
import { LanguagePills } from "../LanguagePills";
import { MessageMenu, type OnDelete } from "../MessageMenu";
import { MessagePreview } from "../MessagePreview";
import { TypeLabel } from "../TypeLabel";

interface MessageCardProps {
  message: InteractiveMessage;
  languages: readonly Language[];
  onDuplicate: (message: InteractiveMessage) => void;
  onDelete: OnDelete;
}

/** A gallery card: the message as the contact sees it, then its name, type and languages. */
export function MessageCard({ message, languages, onDuplicate, onDelete }: MessageCardProps) {
  const location = useLocation();
  return (
    <Card className="relative h-full gap-stack px-4 focus-within:ring-2 focus-within:ring-ring hover:ring-foreground/20">
      <div aria-hidden="true" className="flex max-h-56 flex-col overflow-hidden rounded-lg bg-chat-surface p-3">
        {message.content ? <MessagePreview content={message.content} showHeader={message.sendWithTitle} /> : null}
      </div>
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="truncate text-subheading">
            <Link
              {...editLink(message.id, location.pathname + location.search)}
              className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']"
            >
              {message.label}
            </Link>
          </h2>
          <span className="text-body-sm text-muted-foreground">
            <TypeLabel type={message.type} content={message.content} />
          </span>
        </div>
        <MessageMenu message={message} onDuplicate={onDuplicate} onDelete={onDelete} className="relative" />
      </div>
      <LanguagePills message={message} languages={languages} />
    </Card>
  );
}
