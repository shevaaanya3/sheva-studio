import Link from "next/link";
import { Mark } from "@/components/icons";
import "./admin.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Portfolio editor",
  robots: { index: false, follow: false },
};
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="mast">
        <div className="wrap mast-inner">
          <Link href="/" className="wordmark">
            <Mark />
            sheva<span>.</span>
          </Link>
          <span className="mono">Portfolio editor</span>
        </div>
      </header>
      <main id="main" className="admin wrap">
        {children}
      </main>
    </>
  );
}
