import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Không tìm thấy trang</h1>
        <Link href="/" className="mt-3 inline-block text-sm text-blue-700 underline">
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}
