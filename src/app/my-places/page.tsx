import type { Metadata } from "next";
import { RequireAuth } from "@/components/RequireAuth";
import MyPlacesPage from "@/components/pages/MyPlacesPage";

export const metadata: Metadata = {
  title: "My Places | WayGuard",
};

export default function MyPlaces() {
  return (
    <RequireAuth>
      <MyPlacesPage />
    </RequireAuth>
  );
}
