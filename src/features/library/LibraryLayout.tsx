import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";
import { SectionNav } from "@/components/SectionNav";
import { useLibraryPages } from "./use-library-pages";

/** The Library's pages in a column beside the one open, as in the prototype; picking one swaps the page. */
export function LibraryLayout() {
  const { t } = useTranslation();
  const pages = useLibraryPages();
  return (
    <div className="flex flex-col gap-section md:flex-row">
      <div className="flex shrink-0 flex-col gap-stack md:w-56 md:border-r md:pr-4">
        <p className="px-3 text-subheading">{t("nav.library")}</p>
        <SectionNav
          label={t("nav.library")}
          variant="column"
          className="[&_ul]:w-full"
          items={pages.map((page) => ({
            id: page.id,
            label: t(page.label),
            destination: page.target,
            icon: page.icon,
          }))}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <Outlet />
      </div>
    </div>
  );
}
