import Link from "next/link";
import { getProfile } from "@/lib/portfolio";
import { backend } from "@/lib/config";
import { Arrow } from "./icons";
export async function Footer() {
  const profile = await getProfile();
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div>
          <strong>{profile.name}</strong>
          <p className="mono">
            {backend()
              ? "Independent portfolio"
              : "Preview edition / Fictional projects"}
          </p>
        </div>
        <div className="footer-links">
          <Link href="/about#contact">
            Contact <Arrow size={15} />
          </Link>
          {profile.email && (
            <a href={"mailto:" + profile.email}>
              Email <Arrow size={15} />
            </a>
          )}
          {profile.linkedin && (
            <a href={profile.linkedin}>
              LinkedIn <Arrow size={15} />
            </a>
          )}
          {profile.cv && (
            <a href={profile.cv}>
              CV <Arrow size={15} />
            </a>
          )}
          {!backend() && (
            <Link href="/about/cv">
              Sample CV <Arrow size={15} />
            </Link>
          )}
          <a href="#top">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
