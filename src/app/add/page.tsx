import type { Metadata } from "next";
import { RequireAuth } from "@/components/RequireAuth";
import AddPlacePage from "@/components/pages/AddPlacePage";

export const metadata: Metadata = {
  title: "Add Place | WayGuard",
};

export default function AddPlace() {
  return (
    <RequireAuth>
      <AddPlacePage />
    </RequireAuth>
  );
}
