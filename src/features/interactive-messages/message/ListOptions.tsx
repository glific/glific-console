import type { ListSection } from "../content";

/** A list's options in order, under their section titles. */
export function ListOptions({ sections }: { sections: ListSection[] }) {
  return (
    <div className="flex flex-col gap-stack">
      {sections.map((section, sectionIndex) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: sections have no identity of their own
        <div key={sectionIndex} className="flex flex-col gap-1">
          {section.title ? <span className="text-body-sm font-medium">{section.title}</span> : null}
          <ol className="flex list-decimal flex-col gap-1 pl-5">
            {section.options.map((option, optionIndex) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: options have no identity of their own
              <li key={optionIndex}>
                {option.title}
                {option.description ? (
                  <span className="block text-body-sm text-muted-foreground">{option.description}</span>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
