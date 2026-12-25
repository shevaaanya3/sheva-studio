"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Arrow, Mark } from "./icons";
const pages = ["Home", "Creative", "Product", "Playground", "About"];
export function Header({ mock }: { mock: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="mast">
      <div className="wrap mast-inner">
        <Link
          href="/"
          aria-label="Sheva, home"
          className="wordmark"
          onClick={() => setOpen(false)}
        >
          <Mark />
          sheva<span>.</span>
        </Link>
        <button
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close ×" : "Menu ☰"}
        </button>
        <nav
          aria-label="Main navigation"
          id="main-nav"
          className={open ? "nav open" : "nav"}
        >
          {pages.map((name) => {
            const href = name === "Home" ? "/" : "/" + name.toLowerCase();
            const active =
              path === href ||
              (name === "Playground" && path.startsWith("/playground/"));
            return (
              <Link
                key={name}
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {name}
              </Link>
            );
          })}
        </nav>
        <Link
          className="contact-link"
          href={mock ? "/about/cv" : "/about#contact"}
          onClick={() => setOpen(false)}
        >
          {mock ? "View CV" : "Get in touch"} <Arrow size={16} />
        </Link>
      </div>
    </header>
  );
}
