"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { motion } from "framer-motion";
import Image from "next/image";
import clsx from "clsx";

export function Header() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleGetStartedClick = () => {
    window.open(
      "https://docs.google.com/forms/d/e/1FAIpQLSdKwSvyDJbO_SqZxnhBokvYTEu1SPDL8D0gGqBCLj1sSMijpQ/viewform?usp=dialog",
      "_blank"
    );
  };

  return (
    <header
      className={clsx(
        "fixed top-0 left-0 w-full z-50 transition-all duration-300",
        scrolled ? "bg-white border-b shadow-sm" : "bg-transparent"
      )}
    >
      <div className="container mx-auto  md:px-8 lg:px-16 px-4 h-16 flex items-center justify-between">
        {/* Logo and Brand */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Link href="/" className="flex items-center gap-3">
            <motion.div
              className="h-24 w-24 rounded flex items-center justify-center overflow-hidden"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <Image
                src={scrolled ? "/logo-1.png" : "/logo-2.png"}
                alt="Fitometer Logo"
                width={100}
                height={100}
                className="object-contain"
              />
            </motion.div>

            <span
              className={clsx(
                "font-bold text-2xl transition-colors duration-300",
                scrolled ? "text-black" : "text-white"
              )}
            >
              Fitometer
            </span>
          </Link>
        </motion.div>

        {/* Nav Links */}
        <motion.nav
          className="hidden md:flex items-center gap-6"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          {["features", "pricing"].map((item) => (
            <Link
              key={item}
              href={`#${item}`}
              className={clsx(
                "text-md font-medium transition-colors",
                scrolled
                  ? "text-gray-800 hover:text-emerald-600"
                  : "text-white hover:text-emerald-400"
              )}
            >
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </Link>
          ))}
          <Link
            href="/about"
            className={clsx(
              "text-md font-medium transition-colors",
              scrolled
                ? "text-gray-800 hover:text-emerald-600"
                : "text-white hover:text-emerald-400"
            )}
          >
            About
          </Link>
        </motion.nav>

        {/* CTA Buttons */}
        <motion.div
          className="flex items-center gap-2"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              variant="ghost"
              asChild
              className={clsx(
                "transition-colors",
                scrolled ? "text-emerald-700" : "text-white"
              )}
            >
              <Link href="/login">Sign In</Link>
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={handleGetStartedClick}
            >
              Get Started
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </header>
  );
}
