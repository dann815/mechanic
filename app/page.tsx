import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Link
        href="/demo"
        className="rounded-md bg-black px-8 py-4 text-lg font-semibold text-white transition hover:opacity-90"
      >
        Open Mechanic Chat
      </Link>
    </div>
  );
}
