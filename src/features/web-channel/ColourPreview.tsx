import { useTranslation } from "react-i18next";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { contrastRatio, isHexColour, isNearWhite, normalizeHex, readableOn } from "./branding";

/** The top of the chat and its Send button in the chosen colour, with the text colour the chat will pick for it. */
export function ColourPreview({ colour: raw, name }: { colour: string; name: string }) {
  const { t } = useTranslation();
  const colour = normalizeHex(raw);
  if (!isHexColour(colour)) return null;
  if (isNearWhite(colour)) {
    return (
      <Alert variant="warning">
        <AlertDescription>{t("webChannel.colour.tooLight")}</AlertDescription>
      </Alert>
    );
  }
  const foreground = readableOn(colour);
  const ratio = contrastRatio(colour, foreground);
  // Painted with the user's own colour, which no token can hold.
  const paint = { backgroundColor: colour, color: foreground };
  return (
    <div className="overflow-hidden rounded-lg border">
      <div role="img" aria-label={t("webChannel.colour.preview")}>
        <div className="px-4 py-3 font-medium" style={paint}>
          {name.trim() || t("webChannel.colour.yourOrganisation")}
        </div>
        <div className="px-4 pt-3">
          <span className="inline-block rounded-full px-3 py-1 text-body-sm" style={paint}>
            {t("webChannel.colour.send")}
          </span>
        </div>
      </div>
      <div className="px-4 py-3">
        {/* Outside the image, so screen readers announce whether the colour is readable. */}
        <span className="text-body-sm text-muted-foreground" aria-live="polite">
          {ratio >= 4.5
            ? t("webChannel.colour.readable", { ratio: ratio.toFixed(1) })
            : t("webChannel.colour.hardToRead", { ratio: ratio.toFixed(1) })}
        </span>
      </div>
    </div>
  );
}
