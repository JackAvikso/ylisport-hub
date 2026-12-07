"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function UnassignedRoomsFilter({ checked }: { checked: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  function change(next: boolean) {
    const params = new URLSearchParams(searchParams);
    if (next) params.set("maaramata", "1");
    else params.delete("maaramata");
    const query = params.toString();
    router.replace(query ? pathname + "?" + query : pathname, {
      scroll: false,
    });
  }

  return (
    <label className="checkbox-label lodging-unassigned-filter">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => change(event.currentTarget.checked)}
      />
      Kuva määramata toad
    </label>
  );
}
