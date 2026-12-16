import { MessageMedia } from "@/components/chat/MessageMedia";
import { ListMessage, LocationRequestMessage, QuickReplyMessage } from "@/components/whatsapp";
import type { MessageContent } from "./content";

interface MessagePreviewProps {
  content: MessageContent;
  /** The title goes above the message when it's sent with it. */
  showHeader: boolean;
  /** A list shown open, as the contact sees it after tapping its button. */
  listOpen?: boolean;
}

/** The message as the contact sees it, in WhatsApp's bubbles. */
export function MessagePreview({ content, showHeader, listOpen = false }: MessagePreviewProps) {
  switch (content.type) {
    case "QUICK_REPLY":
      return (
        <QuickReplyMessage
          header={showHeader && !content.media ? content.header : undefined}
          media={content.media ? <MessageMedia kind={content.media.kind} url={content.media.url} /> : undefined}
          body={content.body}
          footer={content.footer}
          options={content.buttons.filter(Boolean)}
        />
      );
    case "LIST":
      return (
        <ListMessage
          header={showHeader ? content.header : undefined}
          body={content.body}
          buttonText={content.listButton || undefined}
          sections={content.sections.map((section) => ({ title: section.title, items: section.options }))}
          expanded={listOpen}
        />
      );
    case "LOCATION_REQUEST_MESSAGE":
      return <LocationRequestMessage body={content.body} />;
  }
}
