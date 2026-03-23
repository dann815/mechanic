import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mechanic Chat",
};

export default function MechanicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
