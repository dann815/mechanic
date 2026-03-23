import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Money Chat",
};

export default function MoneyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
