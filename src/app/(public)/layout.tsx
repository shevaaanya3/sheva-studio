import { backend } from "@/lib/config";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header mock={!backend()} />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
