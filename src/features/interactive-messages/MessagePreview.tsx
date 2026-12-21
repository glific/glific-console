import { MessageMedia } from "@/components/chat/MessageMedia";
import { ListMessage, LocationRequestMessage, QuickReplyMessage } from "@/components/whatsapp";
import type { MessageContent } from "./content";
import { PreviewPlaceholder } from "./PreviewPlaceholder";

interface MessagePreviewProps {
  content: MessageContent;
  /** The title goes above the message when it's sent with it. */
  showHeader: boolean;
  /** A list shown open, as the contact sees it after tapping its button. */
  listOpen?: boolean;
}

function isBlank(content: MessageContent): boolean {
  if (content.body.trim()) return false;
  switch (content.type) {
    case "QUICK_REPLY":
      return !content.header && !content.footer && !content.media && content.buttons.every((button) => !button);
    case "LIST":
      return (
        !content.header &&
        !content.listButton &&
        content.sections.every((section) => !section.title && section.options.every((option) => !option.title))
      );
    case "LOCATION_REQUEST_MESSAGE":
      return true;
  }
}

/** The message as the contact sees it, in WhatsApp's bubbles. */
export function MessagePreview({ content, showHeader, listOpen = false }: MessagePreviewProps) {
  if (isBlank(content)) return <PreviewPlaceholder type={content.type} />;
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
