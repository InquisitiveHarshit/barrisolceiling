"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, Phone } from "lucide-react";
import LeadModal from "./LeadModal";
import { trackPhoneClick, trackCtaClick } from "@/lib/gtag";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const pathname = usePathname();

  // Lock body scroll for mobile menu / modal
  useEffect(() => {
    document.body.style.overflow = isOpen || modalOpen ? "hidden" : "unset";
    return () => { document.body.style.overflow = "unset"; };
  }, [isOpen, modalOpen]);

  const navLinks = [
    { name: "Home",     path: "/" },
    { name: "About",    path: "/about" },
    { name: "Services", path: "/service" },
    { name: "Gallery",  path: "/gallery" },
    { name: "Blogs",    path: "/blog" },
    { name: "Contact",  path: "/contact" },
  ];

  const openModal = () => {
    setIsOpen(false);
    setModalOpen(true);
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#0C0E12]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 sm:h-24 flex items-center justify-between gap-4">

          {/* Logo & brand */}
          <Link className="flex items-center gap-3 group shrink-0" href="/">
            <div className="p-1.5 bg-white rounded flex items-center justify-center border border-white/20 shadow-[0_0_15px_rgba(123,44,191,0.2)]">
              <img
                alt="Berrisol & Illusion Decors Logo"
                className="h-8 sm:h-10 w-auto object-contain"
                src="/logo.png"
              />
            </div>
            <div className="hidden sm:flex flex-col">
              <span
                className="text-lg sm:text-xl tracking-[0.06em] text-white font-medium uppercase leading-tight group-hover:text-[#A62681] transition-colors"
                style={{ fontFamily: "Georgia, serif" }}
              >
                Berrisol
              </span>
              <span className="font-mono text-[9px] tracking-[0.12em] uppercase text-[#A62681] font-semibold">
                &amp; Illusion Decors
              </span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8 font-mono text-xs xl:text-[13px] uppercase tracking-[0.12em] text-[#8E94A0]">
            {navLinks.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={
                    isActive
                      ? "text-white border-b-2 border-[#A62681] pb-1 font-bold"
                      : "hover:text-[#E4B5FF] transition-colors font-medium"
                  }
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex flex-col items-center gap-1">
              <Link
                href="/contact"
                onClick={() => trackCtaClick("Book Site Survey", "Navbar Desktop Header", "/contact")}
                className="group inline-flex items-center gap-2 px-5 min-h-10 bg-[#A62681] hover:bg-[#B52C94] text-white text-sm font-semibold tracking-wide rounded-md whitespace-nowrap transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Book a site survey</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-[3px]" />
              </Link>
              <a
                href="tel:+919540593079"
                onClick={() => trackPhoneClick("Navbar Desktop Header")}
                className="font-mono text-[13px] font-medium text-white hover:text-[#E58BDD] transition-colors whitespace-nowrap"
              >
                <span className="text-[#E58BDD] font-semibold">Direct:</span>{" "}
                +91 9540593079
              </a>
            </div>

            <button
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden p-2 text-white bg-white/10 rounded-lg relative z-50"
              aria-label="Toggle Menu"
            >
              {isOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 bg-[#0C0E12] pt-20 px-6 flex flex-col h-[100dvh] overflow-y-auto"
          >
            <ul className="flex flex-col gap-5 font-mono text-base uppercase tracking-[0.14em] text-[#8E94A0] mt-6">
              {navLinks.map((item, i) => {
                const isActive = pathname === item.path;
                return (
                  <motion.li
                    key={item.name}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: i * 0.05 }}
                  >
                    <Link
                      href={item.path}
                      onClick={() => setIsOpen(false)}
                      className={`block py-2 border-b border-white/5 transition-colors ${
                        isActive
                          ? "text-white font-bold border-[#A62681]/40"
                          : "hover:text-[#E4B5FF]"
                      }`}
                    >
                      {item.name}
                    </Link>
                  </motion.li>
                );
              })}
            </ul>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.3 }}
              className="mt-auto mb-10 w-full pt-6"
            >
              <Link
                href="/contact"
                onClick={() => {
                  setIsOpen(false);
                  trackCtaClick("Book Site Survey", "Navbar Mobile Drawer", "/contact");
                }}
                className="group w-full flex items-center justify-center gap-2 min-h-12 px-6 bg-[#A62681] hover:bg-[#B52C94] text-white text-sm font-semibold tracking-wide rounded-md transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Book a site survey</span>
                <ArrowRight className="w-[18px] h-[18px]" />
              </Link>
              <a
                href="tel:+919540593079"
                onClick={() => trackPhoneClick("Navbar Mobile Drawer")}
                className="mt-3 flex items-center justify-center gap-1.5 font-mono text-sm font-medium text-white hover:text-[#E58BDD] transition-colors"
              >
                <span className="text-[#E58BDD]">Direct:</span>
                +91 9540593079
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <LeadModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />

      {/* Floating call button — mobile only, bottom-left */}
      <motion.a
        href="tel:+919540593079"
        onClick={() => trackPhoneClick("Floating Call Button")}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1, type: "spring", stiffness: 260, damping: 20 }}
        className="lg:hidden fixed bottom-6 left-5 z-50 flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-[#6A2C91] to-[#A62681] shadow-[0_0_20px_rgba(166,38,129,0.55)] text-white"
        aria-label="Call us"
      >
        {/* pulse ring */}
        <span className="absolute inset-0 rounded-full bg-[#A62681]/40 animate-ping" />
        <Phone className="w-6 h-6 relative z-10" fill="white" strokeWidth={0} />
      </motion.a>
    </>
  );
}
