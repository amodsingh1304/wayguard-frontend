import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/RequireAuth";
import EditPlacePage from "@/components/pages/EditPlacePage";

export const metadata: Metadata = {
  title: "Edit Place | WayGuard",
};

export default function EditPlace() {
  return (
    <Suspense fallback={<p className="text-slate-600">Loading editor...</p>}>
      <RequireAuth>
        <EditPlacePage />
      </RequireAuth>
    </Suspense>
  );
}
