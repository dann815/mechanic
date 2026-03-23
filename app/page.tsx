import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center gap-3 p-6">
      <Link
        href="/mechanic"
        className="rounded-md bg-black px-8 py-4 text-lg font-semibold text-white transition hover:opacity-90"
      >
        Open Mechanic Chat
      </Link>
      <Link
        href="/money"
        className="rounded-md border border-zinc-300 px-8 py-4 text-lg font-semibold text-zinc-900 transition hover:border-black dark:border-zinc-700 dark:text-zinc-100"
      >
        Open Money Chat
      </Link>
    </div>
  );
}
