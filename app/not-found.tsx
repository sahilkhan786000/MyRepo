"use client";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

function NotFound() {
  return (
    <div className="relative min-h-screen flex items-end justify-center text-white overflow-hidden pb-16">
      <div className="absolute inset-0 z-0">
        <Image
          src="/404.png"
          alt="Gym background"
          layout="fill"
          objectFit="cover"
          className="brightness-50"
          priority
        />
      </div>

      <motion.div
        className="relative z-10 text-center p-6 max-w-md"
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        <motion.p
          className="text-lg mb-6 text-gray-300"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          Oops! The page you are looking for might have been removed or doesn't
          exist.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            delay: 0.7,
            duration: 0.5,
            type: "spring",
            stiffness: 200,
          }}
        >
          <Button
            asChild
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-lg px-8 py-4"
          >
            <Link href="/">Go to Homepage</Link>
          </Button>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default NotFound;
