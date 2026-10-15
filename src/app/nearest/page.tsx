import type { Metadata } from "next";
import NearestPlacesPage from "@/components/pages/NearestPlacesPage";

export const metadata: Metadata = {
  title: "Find Nearest | WayGuard",
};

export default function NearestPlaces() {
  return <NearestPlacesPage />;
}
