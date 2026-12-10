"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  ChevronDown,
  CreditCard,
  Mail,
  MapPin,
  Phone,
  Smartphone,
  Wallet,
} from "lucide-react";

import newsletterService from "@/services/newsletterService";
import {
  BRAND_ASSETS,
  BRAND_NAME,
  BRAND_SUPPORT_EMAIL,
  BRAND_TAGLINE,
} from "@/config/brand";

const footerSections = [
  {
    title: "Quick Links",
    links: [
      { label: "All Products", href: "/products" },
      { label: "Categories", href: "/categories" },
      { label: "New Arrivals", href: "/products?isNewArrival=true&sort=newest" },
      { label: "Featured Products", href: "/products?isFeatured=true" },
      { label: "About Us", href: "/about" },
    ],
  },
  {
    title: "Customer Support",
    links: [
      { label: "Contact Us", href: "/contact" },
      { label: "FAQ", href: "/faq" },
      { label: "My Orders", href: "/account/orders" },
      { label: "My Account", href: "/account" },
    ],
    contact: true,
  },
  {
    title: "Legal Information",
    links: [
      { label: "Return & Refund Policy", href: "/return-policy" },
      { label: "Shipping & Delivery Policy", href: "/shipping-policy" },
      { label: "Privacy Policy", href: "/privacy-policy" },
      {
        label: "Privacy & Analytics Settings",
        href: "/privacy-policy#privacy-analytics-settings",
      },
      { label: "Terms & Conditions", href: "/terms" },
    ],
  },
];

const contactDetails = [
  { icon: Mail, text: BRAND_SUPPORT_EMAIL },
  { icon: Phone, text: "Contact support for assistance" },
  { icon: MapPin, text: "India" },
];

const socialLinks = [
  { label: "Facebook", href: "#", icon: "facebook" },
  { label: "Instagram", href: "#", icon: "instagram" },
  { label: "YouTube", href: "#", icon: "youtube" },
];

const paymentMethods = [
  { label: "UPI", icon: Smartphone },
  { label: "Credit / debit cards", icon: CreditCard },
  { label: "Net banking", icon: Wallet },
  { label: "Cash on delivery", icon: Banknote },
];

function SocialIcon({ type }) {
  if (type === "facebook") {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
        <path
          fill="currentColor"
          d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.4-.1-2.7-.1-2.7 0-4.5 1.6-4.5 4.7V10H6.7v3h2.9v8h3.9Z"
        />
      </svg>
    );
  }

  if (type === "instagram") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="3.7" />
        <circle cx="17.7" cy="6.6" r=".8" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="currentColor"
        d="M23.2 7.1a3 3 0 0 0-2.1-2.2C19.2 4.4 12 4.4 12 4.4s-7.2 0-9.1.5A3 3 0 0 0 .8 7.1 31 31 0 0 0 .3 12c0 1.7.2 3.3.5 4.9a3 3 0 0 0 2.1 2.2c1.9.5 9.1.5 9.1.5s7.2 0 9.1-.5a3 3 0 0 0 2.1-2.2c.3-1.6.5-3.2.5-4.9s-.2-3.3-.5-4.9ZM9.7 15.6V8.4l6.3 3.6-6.3 3.6Z"
      />
    </svg>
  );
}

export default function Footer() {
  const [currentYear, setCurrentYear] = useState("2026");
  const [email, setEmail] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [newsletterFeedback, setNewsletterFeedback] = useState(null);

  useEffect(() => {
    queueMicrotask(() => setCurrentYear(String(new Date().getFullYear())));
  }, []);

  const handleNewsletterSubmit = async (event) => {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail.length > 254) {
      setNewsletterFeedback({
        type: "error",
        message: "Email address is too long.",
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setNewsletterFeedback({
        type: "error",
        message: "Please enter a valid email address.",
      });
      return;
    }

    setIsSubscribing(true);
    setNewsletterFeedback(null);

    try {
      const response = await newsletterService.subscribeNewsletter(
        normalizedEmail
      );
      setEmail("");
      setNewsletterFeedback({
        type: "success",
        message: response?.message || "You are subscribed to ELENZO updates.",
      });
    } catch (error) {
      setNewsletterFeedback({
        type: "error",
        message:
          error?.response?.data?.message ||
          error?.message ||
          "Unable to subscribe. Please try again.",
      });
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <footer className="elz-storefront__footer relative mt-auto w-full border-t border-[#E2E8F0] bg-[#F8FAFC] pb-20 text-[#101828] sm:pb-0">
      <div className="mh-container">
        <div className="grid grid-cols-1 gap-8 border-b border-[#E2E8F0] py-8 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-9 sm:py-10 lg:grid-cols-[1.35fr_repeat(3,minmax(0,1fr))] lg:gap-10 lg:py-11">
          <div className="min-w-0 sm:col-span-2 lg:col-span-1">
            <Link
              href="/"
              aria-label={`${BRAND_NAME} Home`}
              className="inline-flex items-center"
            >
              <Image
                src={BRAND_ASSETS.logo}
                alt={`${BRAND_NAME} - ${BRAND_TAGLINE}`}
                width={856}
                height={224}
                className="h-9 w-auto object-contain sm:h-10"
              />
            </Link>

            <p className="mt-3 max-w-sm text-sm leading-6 text-[#64748B]">
              Discover quality gadgets and electronics designed to make your
              everyday digital life smarter, easier, and better.
            </p>

            <nav aria-label="Social media" className="mt-4 flex items-center gap-2">
              {socialLinks.map(({ label, href, icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#475467] transition hover:border-[#0755E9]/40 hover:bg-[#EFF6FF] hover:text-[#0755E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9]"
                >
                  <SocialIcon type={icon} />
                </a>
              ))}
            </nav>
          </div>

          {footerSections.map(({ title, links, contact }) => (
            <details key={title} open className="min-w-0">
              <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[#101828] marker:hidden [&::-webkit-details-marker]:hidden">
                <span>{title}</span>
                <ChevronDown
                  size={16}
                  className="shrink-0 text-[#64748B] transition-transform open:rotate-180"
                  aria-hidden="true"
                />
              </summary>

              <ul className="mt-2 space-y-2.5">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="inline-flex min-h-8 max-w-full items-center text-sm text-[#64748B] transition-colors hover:text-[#0755E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9]"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>

              {contact && (
                <ul className="mt-4 space-y-3 border-t border-[#E2E8F0] pt-3">
                  {contactDetails.map(({ icon: Icon, text }) => (
                    <li
                      key={text}
                      className="flex min-w-0 items-center gap-2.5 text-xs leading-5 text-[#64748B]"
                    >
                      <Icon
                        size={15}
                        className="shrink-0 text-[#0755E9]"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 break-words">{text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </details>
          ))}
        </div>

        <section
          aria-labelledby="footer-newsletter-heading"
          className="grid gap-4 border-b border-[#E2E8F0] py-7 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] sm:items-center sm:gap-8 sm:py-8"
        >
          <div>
            <h2
              id="footer-newsletter-heading"
              className="text-base font-semibold text-[#101828]"
            >
              Get ELENZO updates
            </h2>
            <p className="mt-1 text-sm leading-5 text-[#64748B]">
              New arrivals and offers, delivered to your inbox.
            </p>
          </div>

          <div className="min-w-0">
            <form
              onSubmit={handleNewsletterSubmit}
              className="flex min-w-0 flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="footer-newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-newsletter-email"
                type="email"
                name="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (newsletterFeedback?.type === "error") {
                    setNewsletterFeedback(null);
                  }
                }}
                autoComplete="email"
                maxLength={254}
                required
                disabled={isSubscribing}
                placeholder="Enter your email address"
                className="h-11 min-w-0 flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm text-[#101828] outline-none placeholder:text-[#98A2B3] focus:border-[#0755E9] focus:ring-2 focus:ring-[#0755E9]/15 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isSubscribing}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0755E9] px-4 text-sm font-semibold text-white transition hover:bg-[#0645C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0755E9] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
              >
                {isSubscribing ? "Subscribing…" : "Subscribe"}
                {!isSubscribing && <ArrowRight size={15} aria-hidden="true" />}
              </button>
            </form>

            {newsletterFeedback && (
              <p
                role={newsletterFeedback.type === "error" ? "alert" : "status"}
                className={`mt-2 text-xs ${
                  newsletterFeedback.type === "error"
                    ? "text-red-600"
                    : "text-emerald-700"
                }`}
              >
                {newsletterFeedback.message}
              </p>
            )}
          </div>
        </section>

        <section
          aria-label="Accepted payment methods"
          className="flex flex-col gap-3 border-b border-[#E2E8F0] py-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <h2 className="shrink-0 text-sm font-semibold text-[#101828]">
            Payments accepted
          </h2>
          <ul className="flex min-w-0 flex-wrap gap-2">
            {paymentMethods.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#64748B]"
              >
                <Icon size={14} className="text-[#0755E9]" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col items-center gap-2 py-5 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-xs leading-5 text-[#64748B]">
            © {currentYear}{" "}
            <span className="font-semibold text-[#101828]">{BRAND_NAME}.</span>{" "}
            All rights reserved.
          </p>
          <p className="text-xs text-[#64748B]">
            Secure online payments via Razorpay or Cash on Delivery.
          </p>
        </div>
      </div>
    </footer>
  );
}
