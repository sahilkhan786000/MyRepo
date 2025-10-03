"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  Users,
  Dumbbell,
  Calendar,
  CreditCard,
  BarChart3,
  Star,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { Header } from "@/components/header";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import Image from "next/image";

export default function LandingPage() {
  const router = useRouter();
  const features = [
    {
      icon: Users,
      title: "Member Management",
      description:
        "Complete member profiles, package tracking, and attendance monitoring",
    },
    {
      icon: Dumbbell,
      title: "Trainer Management",
      description:
        "Manage trainers, schedules, specializations, and performance tracking",
    },
    {
      icon: Calendar,
      title: "Activity Scheduling",
      description:
        "Organize classes, activities, and gym schedules with capacity management",
    },
    {
      icon: CreditCard,
      title: "Payment Tracking",
      description:
        "Invoice generation, payment monitoring, and revenue reporting",
    },
    {
      icon: BarChart3,
      title: "Analytics & Reports",
      description:
        "Comprehensive insights into gym performance and member behavior",
    },
    {
      icon: CheckCircle,
      title: "Real-time Dashboard",
      description:
        "Live updates on member check-ins, KPIs, and operational metrics",
    },
  ];

  const testimonials = [
    {
      name: "Vikas",
      role: "Soulfit Owner",
      content: "Great.",
      rating: 5,
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
      },
    },
  };

  const handleGrabClick = () => {
    window.open(
      "https://docs.google.com/forms/d/e/1FAIpQLSdKwSvyDJbO_SqZxnhBokvYTEu1SPDL8D0gGqBCLj1sSMijpQ/viewform?usp=dialog",
      "_blank"
    );
  };

  // New code for Hero section parallax
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  return (
    <div className="min-h-screen overflow-hidden bg-gradient-to-b from-emerald-50 to-white">
      <Header />
      <section
        id="hero"
        ref={heroRef}
        className="relative container mx-auto px-4 min-h-screen flex flex-col justify-center items-center text-center overflow-hidden"
      >
        <motion.div
          className="absolute inset-0 z-0 overflow-hidden"
          style={{ y: backgroundY }}
        >
          <video
            className="w-full h-full object-cover"
            src="https://assets.mixkit.co/videos/45874/45874-720.mp4"
            autoPlay
            loop
            muted
            playsInline
          >
            Your browser does not support the video tag.
          </video>
          <div className="absolute inset-0 bg-black/50" />
        </motion.div>

        <motion.div
          className="relative z-10 max-w-4xl mx-auto text-white"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          style={{ y: contentY }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          ></motion.div>
          <motion.h1
            className="text-5xl md:text-6xl font-bold tracking-tight mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            Manage Your Gym Like a<span className="text-emerald-400"> Pro</span>
          </motion.h1>
          <motion.p
            className="text-xl text-emerald-100 mb-8 max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            Complete gym management solution for memberships, trainers,
            activities, payments, and analytics. Streamline operations and grow
            your fitness business.
          </motion.p>
          <motion.div
            className="flex flex-col sm:flex-row gap-4 justify-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            <Button
              size="lg"
              className="bg-emerald-400 text-emerald-950 hover:bg-emerald-500"
              onClick={handleGrabClick}
            >
              Get Started Free
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button size="lg" className="text-black" variant="outline" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          </motion.div>
        </motion.div>
      </section>

      <section id="features" className="container mx-auto px-4 py-20">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true, amount: 0.5 }}
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Everything You Need
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Powerful features designed specifically for gym owners and fitness
            professionals
          </p>
        </motion.div>
        <motion.div
          className="grid gap-8 md:grid-cols-2 lg:grid-cols-3"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          {features.map((feature, index) => (
            <motion.div key={index} variants={itemVariants}>
              <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow h-full">
                <CardHeader>
                  <motion.div
                    className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center mb-4"
                    whileHover={{ scale: 1.1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 10 }}
                  >
                    <feature.icon className="h-6 w-6 text-emerald-600" />
                  </motion.div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </section>
      <section id="pricing" className="container mx-auto px-4 py-20">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true, amount: 0.5 }}
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Simple & Transparent Pricing
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Find the perfect plan for your gym, with no hidden fees.
          </p>
        </motion.div>
        <motion.div
          className="grid gap-8 lg:grid-cols-2 max-w-3xl mx-auto"
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          viewport={{ once: true, amount: 0.5 }}
        >
          <Card className="flex flex-col justify-between border-2 border-emerald-500 shadow-xl">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-center text-emerald-600">
                INTRODUCTORY OFFER
              </CardTitle>
              <CardDescription className="text-center text-sm">
                For a limited time only!
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center">
              <div className="text-4xl md:text-5xl font-extrabold text-emerald-600 mb-2">
                Lifetime Free
              </div>
              <p className="text-lg text-muted-foreground text-center mb-4">
                The first 100 gyms get our complete system for free, forever.
              </p>
              <Button
                onClick={handleGrabClick}
                size="lg"
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                Grab the Offer Now!
              </Button>
            </CardContent>
          </Card>
          <Card className="flex flex-col justify-between shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-center">
                Standard Plan
              </CardTitle>
              <CardDescription className="text-center text-sm">
                Coming soon after the introductory offer.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center">
              <div className="text-4xl md:text-5xl font-extrabold mb-2">
                $XX
                <span className="text-lg font-normal text-muted-foreground">
                  /mo
                </span>
              </div>
              <p className="text-base text-muted-foreground text-center mb-4">
                All features included for a monthly fee.
              </p>
              <Button size="lg" variant="outline" disabled>
                Learn More
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </section>

      <section className="bg-emerald-600 text-white py-20">
        <div className="container mx-auto px-4">
          <motion.div
            className="grid gap-8 md:grid-cols-4 text-center"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.5 }}
          >
            {[
              { number: "2", label: "Gyms Using Our System" },
              { number: "300+", label: "Members Managed" },
              { number: "99.9%", label: "Uptime Guarantee" },
              { number: "24/7", label: "Customer Support" },
            ].map((stat, index) => (
              <motion.div key={index} variants={itemVariants}>
                <motion.div
                  className="text-4xl font-bold mb-2"
                  initial={{ scale: 0 }}
                  whileInView={{ scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 100,
                    delay: index * 0.1,
                  }}
                  viewport={{ once: true }}
                >
                  {stat.number}
                </motion.div>
                <div className="text-emerald-100">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
      <section className="container mx-auto px-4 py-20">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true, amount: 0.5 }}
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            What Our Customers Say
          </h2>
          <p className="text-xl text-muted-foreground">
            Join hundreds of satisfied gym owners
          </p>
        </motion.div>
        <motion.div
          className="grid gap-8 md:grid-cols-3"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          {testimonials.map((testimonial, index) => (
            <motion.div key={index} variants={itemVariants}>
              <Card className="border-0 shadow-lg h-full">
                <CardHeader>
                  <div className="flex items-center gap-1 mb-2">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.1 }}
                        viewport={{ once: true }}
                      >
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      </motion.div>
                    ))}
                  </div>
                  <CardDescription className="text-base italic">
                    "{testimonial.content}"
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="font-semibold">{testimonial.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {testimonial.role}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <section className="bg-gray-50 py-20">
        <motion.div
          className="container mx-auto px-4 text-center"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true, amount: 0.5 }}
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Transform Your Gym?
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join thousands of gym owners who trust Fitometer CRM to manage their
            business
          </p>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              size="lg"
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleGrabClick}
            >
              Start Your Free Trial
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </motion.div>
        </motion.div>
      </section>

      <footer id="about" className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4 md:px-8 lg:px-16">
          <div className="grid gap-8 md:grid-cols-3">
            {/* Left Section: Brand Info */}
            <div className="text-center md:text-left">
              <div className="flex justify-center md:justify-start items-center gap-2 mb-4">
                <Image
                  src="/logo-2.png"
                  alt="Fitometer logo"
                  width={96}
                  height={96}
                  className="rounded"
                />
                <span className="font-bold text-2xl">Fitometer</span>{" "}
              </div>
              <p className="text-gray-400 max-w-sm mx-auto md:mx-0">
                The complete gym management solution for modern fitness
                businesses.
              </p>
            </div>

            {/* Center Section: Product Links */}
            <div className="text-center">
              <h3 className="font-semibold mb-4">Product</h3>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <Link
                    href="#features"
                    className="hover:text-white transition-colors"
                  >
                    Features
                  </Link>
                </li>
                <li>
                  <Link
                    href="#pricing"
                    className="hover:text-white transition-colors"
                  >
                    Pricing
                  </Link>
                </li>
              </ul>
            </div>

          
            <div className="text-center md:text-right">
              <h3 className="font-semibold mb-4">Support</h3>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <Link
                    href="/contact"
                    className="hover:text-white transition-colors"
                  >
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link
                    href="/about"
                    className="hover:text-white transition-colors"
                  >
                    About Us
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Copyright */}
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2025@fitometer.club CRM All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
