import type { Metadata } from "next";
import RegisterPage from "@/components/pages/RegisterPage";

export const metadata: Metadata = {
  title: "Register | WayGuard",
};

export default function Register() {
  return <RegisterPage />;
}
