"use client";

import Image from "next/image";
import Link from "next/link";
import { GridPagination } from "@/components/profile/GridPagination";
import { mediaPanelGridOptions, usePaginatedGrid } from "@/hooks/usePaginatedGrid";
import type { ActivityRole } from "@/lib/lawyer-activities";

type PaginatedRoleCardGridProps = {
  roles: ActivityRole[];
};

export function PaginatedRoleCardGrid({ roles }: PaginatedRoleCardGridProps) {
  const { page, setPage, totalPages, showPagination, visibleItems, gridClassName } =
    usePaginatedGrid(roles.length, mediaPanelGridOptions);

  return (
    <div>
      <ul className={gridClassName}>
        {roles.map((role, index) => {
          const hidden =
            index < visibleItems.start || index >= visibleItems.end ? "hidden" : "";
          const body = (
            <>
              {role.image ? (
                <div className="relative aspect-[16/10] overflow-hidden border-b border-beige-dark bg-beige/30">
                  <Image
                    src={role.image.src}
                    alt={role.image.alt}
                    fill
                    className="object-cover"
                    sizes="(max-width: 767px) 50vw, (max-width: 1279px) 33vw, 25vw"
                  />
                </div>
              ) : null}
              <div className="p-3 sm:p-4">
                <h3 className="text-sm font-semibold leading-snug text-navy md:text-base">
                  {role.title}
                </h3>
                {role.subtitle ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-navy/70 md:text-sm">
                    {role.subtitle}
                  </p>
                ) : null}
                <p className="mt-1.5 text-xs text-navy/70 md:text-sm">{role.period}</p>
              </div>
            </>
          );

          return (
            <li key={`${role.title}-${role.period}`} className={hidden}>
              {role.href ? (
                <Link
                  href={role.href}
                  className="card-action card-action--media block h-full overflow-hidden no-underline"
                >
                  {body}
                </Link>
              ) : (
                <div className="card-static overflow-hidden">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      {showPagination ? (
        <GridPagination page={page} totalPages={totalPages} onPageChange={setPage} />
      ) : null}
    </div>
  );
}
