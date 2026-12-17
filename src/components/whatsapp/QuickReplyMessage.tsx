import type { ReactNode } from "react";
import { BubbleCard } from "./BubbleCard";
import { BubbleMeta } from "./BubbleMeta";
import { WhatsAppText } from "./WhatsAppText";

interface QuickReplyMessageProps {
  /** Shown bold above the body (an interactive message's title, when it's sent with it). */
  header?: string;
  /** An image, video or document above the body. */
  media?: ReactNode;
  body: string;
  /** Shown small and muted under the body. */
  footer?: string;
  /** Up to 3 reply buttons. */
  options: string[];
  time?: string;
}

export function QuickReplyMessage({ header, media, body, footer, options, time }: QuickReplyMessageProps) {
  return (
    <div className="flex w-full max-w-64 flex-col gap-1 self-start">
      <BubbleCard>
        {media}
        {header ? <div className="font-semibold">{header}</div> : null}
        <div className="whitespace-pre-wrap">
          <WhatsAppText>{body}</WhatsAppText>
        </div>
        {footer ? <div className="text-caption text-muted-foreground">{footer}</div> : null}
        <BubbleMeta {...(time ? { time } : {})} />
      </BubbleCard>
      {options.map((option, index) => (
        <div
          // Labels can repeat while a message is being written.
          // biome-ignore lint/suspicious/noArrayIndexKey: the options have no identity of their own
          key={index}
          className="rounded-xl bg-chat-inbound py-2 text-center text-body-sm font-medium text-info shadow-xs"
        >
          {option}
        </div>
      ))}
    </div>
  );
}
