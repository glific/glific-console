import { type ComponentProps, Fragment, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { type NavLinkTarget, NavTargetLink } from "@/components/NavTargetLink";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  destination: NavLinkTarget;
}

interface PageHeaderProps extends Omit<ComponentProps<"header">, "title"> {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** The pages above this one, outermost first; the title is the current page. */
  breadcrumbs?: readonly Crumb[];
  sections?: ReactNode;
  /** 2 when the page sits inside another page's header, as a Settings tab does. */
  headingLevel?: 1 | 2;
}

export function PageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  sections,
  headingLevel = 1,
  className,
  ...props
}: PageHeaderProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const { t } = useTranslation();
  return (
    <header data-slot="page-header" className={cn("flex flex-col gap-stack", className)} {...props}>
      <div className="flex flex-wrap items-start justify-between gap-stack">
        <div className="flex min-w-0 flex-col gap-1">
          {breadcrumbs?.length ? (
            <Breadcrumb aria-label={t("breadcrumb.label")}>
              <BreadcrumbList>
                {breadcrumbs.map((crumb) => (
                  <Fragment key={crumb.label}>
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild>
                        <NavTargetLink destination={crumb.destination}>{crumb.label}</NavTargetLink>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                  </Fragment>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
          ) : null}
          <Heading className={headingLevel === 1 ? "text-title" : "text-heading"}>{title}</Heading>
          {description ? <p className="text-body text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-inline">{actions}</div> : null}
      </div>
      {sections}
    </header>
  );
}
