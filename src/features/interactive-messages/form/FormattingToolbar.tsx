import { BoldIcon, ItalicIcon, type LucideIcon, StrikethroughIcon } from "lucide-react";
import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { EmojiPicker } from "@/components/ui/emoji-picker";
import { IconButton } from "@/components/ui/icon-button";

// WhatsApp's own formatting marks, so the text reads the same in the preview and on the phone.
const MARKS: readonly { mark: string; icon: LucideIcon; label: "bold" | "italic" | "strikethrough" }[] = [
  { mark: "*", icon: BoldIcon, label: "bold" },
  { mark: "_", icon: ItalicIcon, label: "italic" },
  { mark: "~", icon: StrikethroughIcon, label: "strikethrough" },
];

interface FormattingToolbarProps {
  target: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (value: string) => void;
}

/** Wraps the selected words in WhatsApp's bold, italic or strikethrough marks, or adds an emoji where the cursor is. */
export function FormattingToolbar({ target, value, onChange }: FormattingToolbarProps) {
  const { t } = useTranslation();
  const replace = (from: number, to: number, insert: string, select: [number, number]) => {
    onChange(value.slice(0, from) + insert + value.slice(to));
    // After React writes the new value, so the selection lands on it.
    requestAnimationFrame(() => {
      target.current?.focus();
      target.current?.setSelectionRange(...select);
    });
  };
  const wrap = (mark: string) => {
    const start = target.current?.selectionStart ?? value.length;
    const end = target.current?.selectionEnd ?? value.length;
    replace(start, end, mark + value.slice(start, end) + mark, [start + 1, end + 1]);
  };
  const insertEmoji = (emoji: string) => {
    const at = target.current?.selectionStart ?? value.length;
    replace(at, target.current?.selectionEnd ?? at, emoji, [at + emoji.length, at + emoji.length]);
  };
  return (
    <div role="toolbar" aria-label={t("interactiveMessages.form.formatting.label")} className="flex items-center gap-1">
      {MARKS.map(({ mark, icon, label }) => (
        <IconButton
          key={mark}
          icon={icon}
          size="sm"
          label={t(`interactiveMessages.form.formatting.${label}`)}
          onClick={() => wrap(mark)}
        />
      ))}
      <EmojiPicker size="sm" onEmojiSelect={insertEmoji} />
    </div>
  );
}
