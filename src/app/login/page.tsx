import type { Metadata } from "next";
import LoginPage from "@/components/pages/LoginPage";

export const metadata: Metadata = {
  title: "Login | WayGuard",
};

export default function Login() {
  return <LoginPage />;
}
