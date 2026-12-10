
"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X, Search, ArrowLeft } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import useClientMounted from "@/hooks/useClientMounted";
import { logoutUser } from "@/store/thunks/authThunks";
import { fetchUnreadCount } from "@/store/thunks/notificationThunks";

import Logo from "./navbar/Logo";
import SearchBar from "@/components/search/SearchBar";
import HeaderActions from "./navbar/HeaderActions";
import MobileMenu from "./navbar/MobileMenu";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();

  const { user, isAuthenticated, isInitialized, dispatch } = useAuth();
  const reduxDispatch = useDispatch();

  const cartItems = useSelector(
    (state) => state.cart?.items ?? []
  );

  const wishlistProducts = useSelector(
    (state) => state.wishlist?.products ?? []
  );

  const unreadCount = useSelector(
    (state) => state.notifications?.unreadCount ?? 0
  );

  const mounted = useClientMounted();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const openMobileSearch = useCallback(() => {
    setMobileMenuOpen(false);
    setMobileSearchOpen(true);
  }, []);

  const closeMobileSearch = useCallback(() => {
    setMobileSearchOpen(false);
  }, []);

  // FULL-PAGE AUTH NAVIGATION
  const openLogin = useCallback(() => {
    setMobileMenuOpen(false);
    closeMobileSearch();
    router.push("/login");
  }, [router, closeMobileSearch]);

  const openRegister = useCallback(() => {
    setMobileMenuOpen(false);
    closeMobileSearch();
    router.push("/register");
  }, [router, closeMobileSearch]);

  const authenticated = Boolean(
    mounted && isInitialized && isAuthenticated
  );

  // COUNTS
  const cartCount = cartItems.reduce(
    (total, item) =>
      total + (Number(item.quantity) || 0),
    0
  );

  const wishlistCount = wishlistProducts.length;

  // FETCH NOTIFICATIONS
  useEffect(() => {
    if (!mounted || !isInitialized || !isAuthenticated) {
      return;
    }

    reduxDispatch(fetchUnreadCount());
  }, [
    mounted,
    isInitialized,
    isAuthenticated,
    reduxDispatch,
  ]);

  // CLOSE MENUS ON ROUTE CHANGE
  useEffect(() => {
    queueMicrotask(() => {
      setMobileMenuOpen(false);
      closeMobileSearch();
    });
  }, [pathname, closeMobileSearch]);

  // BODY SCROLL LOCK
  useEffect(() => {
    if (!mobileSearchOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileSearchOpen]);

  // LOGOUT
  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();

      setMobileMenuOpen(false);
      closeMobileSearch();

      router.replace("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // FRAMER MOTION
  const overlayVariants = {
    hidden: {
      opacity: 0,
      y: "100%",
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.35,
        ease: [0.22, 1, 0.36, 1],
        when: "beforeChildren",
        staggerChildren: 0.07,
      },
    },
    exit: {
      opacity: 0,
      y: "100%",
      transition: {
        duration: 0.28,
        ease: [0.4, 0, 1, 1],
      },
    },
  };

  const childVariants = {
    hidden: {
      opacity: 0,
      y: 12,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.3,
        ease: "easeOut",
      },
    },
  };

  return (
    <>
      <header className="elz-storefront__header sticky top-0 z-50 w-full border-b border-[#e8edf4] bg-white/95 shadow-[0_4px_24px_rgba(16,24,40,0.035)] backdrop-blur-xl">
        <div className="mx-auto w-full max-w-[1536px] px-3 sm:px-6 lg:px-8">
          <div className="flex h-[64px] items-center justify-between gap-2 sm:h-[76px] sm:gap-3 lg:gap-6">

            {/* LEFT: MOBILE MENU + LOGO */}
            <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() =>
                  setMobileMenuOpen((prev) => !prev)
                }
                aria-label={
                  mobileMenuOpen ? "Close menu" : "Open menu"
                }
                aria-expanded={mobileMenuOpen}
                className="
                  flex h-9 w-9 shrink-0 items-center
                  justify-center rounded-lg
                  border border-slate-200
                  text-slate-700 transition-all
                  duration-200 hover:bg-blue-50
                  hover:text-blue-600 active:scale-95
                  xl:hidden
                "
              >
                {mobileMenuOpen ? (
                  <X size={19} />
                ) : (
                  <Menu size={19} />
                )}
              </button>

              <Logo />

              <nav
                aria-label="Primary navigation"
                className="ml-2 hidden items-center gap-1 xl:flex"
              >
                <Link
                  href="/products"
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${pathname?.startsWith("/products")
                    ? "bg-[#EFF6FF] text-[#0755E9]"
                    : "text-[#101828] hover:bg-[#EFF6FF] hover:text-[#0755E9]"
                    }`}
                >
                  Shop
                </Link>
                <Link
                  href="/categories"
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${pathname?.startsWith("/categories")
                    ? "bg-[#EFF6FF] text-[#0755E9]"
                    : "text-[#101828] hover:bg-[#EFF6FF] hover:text-[#0755E9]"
                    }`}
                >
                  Categories
                </Link>
                <Link
                  href="/products?isNewArrival=true&sort=newest"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-[#101828] transition-colors hover:bg-[#EFF6FF] hover:text-[#0755E9]"
                >
                  New Arrivals
                </Link>
              </nav>
            </div>

            {/* DESKTOP SEARCH */}
            <div className="hidden min-w-0 max-w-[640px] flex-1 xl:block">
              <SearchBar />
            </div>

            {/* HEADER ACTIONS */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={openMobileSearch}
                aria-label="Open search"
                aria-expanded={mobileSearchOpen}
                className="
                  flex h-9 w-9 items-center
                  justify-center rounded-lg
                  text-slate-700 transition-all
                  duration-200 hover:bg-blue-50
                  hover:text-blue-600 active:scale-95
                  xl:hidden
                "
              >
                <Search size={19} />
              </button>

              <HeaderActions
                user={authenticated ? user : null}
                isAuthenticated={authenticated}
                cartCount={cartCount}
                wishlistCount={wishlistCount}
                unreadCount={unreadCount}
                onLogout={handleLogout}
                onLogin={openLogin}
                onRegister={openRegister}
              />
            </div>
          </div>
        </div>

        {/* MOBILE MENU */}
        <div className="relative">
          <MobileMenu
            isOpen={mobileMenuOpen}
            setIsOpen={setMobileMenuOpen}
            user={authenticated ? user : null}
            isAuthenticated={authenticated}
            cartCount={cartCount}
            wishlistCount={wishlistCount}
            unreadCount={unreadCount}
            onLogout={handleLogout}
            onLogin={openLogin}
            onRegister={openRegister}
          />
        </div>
      </header>

      {/* MOBILE FULL SCREEN SEARCH */}
      <AnimatePresence mode="wait">
        {mobileSearchOpen && (
          <motion.div
            key="mobile-search-overlay"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="
              fixed inset-0 z-[100]
              flex flex-col bg-white xl:hidden
            "
            role="dialog"
            aria-modal="true"
            aria-label="Product search"
          >
            {/* SEARCH HEADER */}
            <motion.div
              variants={childVariants}
              className="
                flex h-[60px] shrink-0 items-center
                gap-3 border-b border-slate-100 px-3
              "
            >
              <button
                type="button"
                onClick={closeMobileSearch}
                aria-label="Close search"
                className="
                  flex h-9 w-9 shrink-0 items-center
                  justify-center rounded-full
                  text-slate-700 transition-all
                  duration-200 hover:bg-slate-100
                  active:scale-95
                "
              >
                <ArrowLeft size={20} />
              </button>

              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-5 text-slate-900">
                  Search ELENZO
                </p>

                <p className="text-[11px] leading-4 text-slate-400">
                  Find gadgets, brands &amp; electronics
                </p>
              </div>

              <button
                type="button"
                onClick={closeMobileSearch}
                aria-label="Close search"
                className="
                  flex h-8 w-8 items-center
                  justify-center rounded-full
                  text-slate-400 transition-all
                  duration-200 hover:bg-slate-100
                "
              >
                <X size={18} />
              </button>
            </motion.div>

            {/* SEARCH INPUT */}
            <motion.div
              variants={childVariants}
              className="min-h-0 flex-1 overflow-y-auto px-3 py-4"
            >
              <SearchBar
                variant="mobile"
                autoFocus
                onSearchSubmit={closeMobileSearch}
              />
            </motion.div>

            {/* BOTTOM INFORMATION */}
            <motion.div
              variants={childVariants}
              className="shrink-0 border-t border-slate-100 px-4 py-3"
            >
              <p className="text-center text-[11px] text-slate-400">
                Discover products, brands and gadgets at ELENZO
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
