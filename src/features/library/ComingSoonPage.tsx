import { ConstructionIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { useNavigation } from "@/features/shell/navigation";
import { NotFoundPage } from "@/routes/NotFoundPage";
import { useLibraryPages } from "./use-library-pages";

/** A Library page not rebuilt here yet: it says so, and opens the page in the current app meanwhile. */
export function ComingSoonPage() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const pages = useLibraryPages();
  const { isLoading } = useNavigation();
  // A trailing slash (a pasted or typed link) is the same page: the column highlights it either way.
  const path = pathname.replace(/\/+$/, "");
  const page = pages.find((p) => "to" in p.target && p.target.to === path);

  if (isLoading) {
    return (
      <div className="flex justify-center p-section">
        <Spinner />
      </div>
    );
  }
  if (!page) return <NotFoundPage />;
  const label = t(page.label);
  return (
    <div className="flex flex-col gap-section">
      <PageHeader title={label} />
      <EmptyState
        icon={<ConstructionIcon />}
        title={t("library.comingSoon.title", { page: label })}
        description={t("library.comingSoon.description")}
        action={
          page.currentAppHref ? (
            <Button variant="outline" asChild>
              <a href={page.currentAppHref}>{t("library.comingSoon.openCurrentApp")}</a>
            </Button>
          ) : null
        }
      />
    </div>
  );
}
