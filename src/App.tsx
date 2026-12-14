import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AppItem,
  DEFAULT_SITE_CONFIG,
  loadStoredSiteConfig,
  mergeSiteConfig,
  SITE_CONFIG_STORAGE_KEY,
  SiteConfig,
} from "./data/siteConfig";

type ViewName =
  | "home"
  | "downloads"
  | "details"
  | "unlock"
  | "about"
  | "eula"
  | "privacy"
  | "terms";

type UnlockState = "locked" | "verifying" | "unlocked";

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp: number[][] = [];
  for (let i = 0; i <= m; i++) dp[i] = [i];
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 3) return false;
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j++) {
    if (haystack[j] === needle[i]) i++;
  }
  return i === needle.length;
}

function tokenMatches(token: string, text: string): boolean {
  const lower = String(text || "").toLowerCase();
  if (!lower) return false;
  if (lower.indexOf(token) !== -1) return true;
  if (token.length >= 4) {
    const maxDist = token.length >= 6 ? 2 : 1;
    const words = lower.split(/[^a-z0-9]+/);
    for (let i = 0; i < words.length; i++) {
      if (words[i] && levenshtein(token, words[i]) <= maxDist) return true;
    }
  }
  return isSubsequence(token, lower);
}

function renderHighlightedText(text: string, tokens: string[]): React.ReactNode {
  const validTokens = tokens.filter((t) => t.length >= 2);
  if (!validTokens.length) return text;

  const escaped = validTokens.map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const regex = new RegExp(`(${escaped.join("|")})`, "ig");
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const isMatch = validTokens.some(
      (tok) => part.toLowerCase() === tok.toLowerCase()
    );
    if (isMatch) {
      return (
        <mark
          key={idx}
          className="rounded-[3px] bg-[rgba(220,38,38,0.35)] px-[3px] text-white"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderHighlightIcon(index: number) {
  const mod = index % 3;
  if (mod === 0) {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    );
  }
  if (mod === 1) {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    );
  }
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export default function App() {
  const [config, setConfig] = useState<SiteConfig>(
    () => loadStoredSiteConfig() || DEFAULT_SITE_CONFIG
  );
  const [activeView, setActiveView] = useState<ViewName>("home");
  const [selectedAppId, setSelectedAppId] = useState<string>(
    () => (loadStoredSiteConfig() || DEFAULT_SITE_CONFIG).APPS[0]?.id || ""
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndices, setOpenFaqIndices] = useState<Record<number, boolean>>(
    {}
  );

  // Screenshot lightbox state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Search popup state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Unlock flow state
  const [unlockState, setUnlockState] = useState<UnlockState>("locked");
  const [progressPct, setProgressPct] = useState(0);
  const [countdownSec, setCountdownSec] = useState(config.countdownSeconds);
  const timerRef = useRef<number | null>(null);

  // Load /site-config.json if no localStorage override exists, and sync live on storage updates from admin.html
  useEffect(() => {
    let active = true;
    const stored = loadStoredSiteConfig();
    if (!stored) {
      fetch("./site-config.json", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data) {
            setConfig(mergeSiteConfig(data));
          }
        })
        .catch(() => {
          // Fall back silently to DEFAULT_SITE_CONFIG
        });
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === SITE_CONFIG_STORAGE_KEY) {
        const updated = loadStoredSiteConfig();
        setConfig(updated || DEFAULT_SITE_CONFIG);
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      active = false;
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const currentApp: AppItem | null = useMemo(() => {
    if (!config.APPS.length) return null;
    return (
      config.APPS.find((a) => a.id === selectedAppId) || config.APPS[0] || null
    );
  }, [config.APPS, selectedAppId]);

  const clearUnlockTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearUnlockTimer();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex !== null && currentApp?.screenshots?.length) {
        if (e.key === "Escape") {
          setLightboxIndex(null);
          return;
        }
        if (e.key === "ArrowRight") {
          setLightboxIndex((prev) =>
            prev === null
              ? null
              : (prev + 1) % currentApp.screenshots.length
          );
          return;
        }
        if (e.key === "ArrowLeft") {
          setLightboxIndex((prev) =>
            prev === null
              ? null
              : (prev - 1 + currentApp.screenshots.length) %
                currentApp.screenshots.length
          );
          return;
        }
      }
      if (e.key === "Escape" && searchOpen) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [searchOpen, lightboxIndex, currentApp]);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  const navigateTo = (view: ViewName) => {
    if (view !== "unlock") {
      clearUnlockTimer();
    }
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setLightboxIndex(null);
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openAppDetails = (appId: string) => {
    const found = config.APPS.find((a) => a.id === appId) || config.APPS[0];
    if (!found) return;
    setSelectedAppId(found.id);
    navigateTo("details");
  };

  const resetUnlockUI = () => {
    clearUnlockTimer();
    setUnlockState("locked");
    setProgressPct(0);
    setCountdownSec(config.countdownSeconds);
  };

  const openUnlockView = (appId: string) => {
    const found = config.APPS.find((a) => a.id === appId) || config.APPS[0];
    if (!found) return;
    setSelectedAppId(found.id);
    resetUnlockUI();
    navigateTo("unlock");
  };

  const handleCloseUnlock = () => {
    clearUnlockTimer();
    if (currentApp) {
      openAppDetails(currentApp.id);
    } else {
      navigateTo("downloads");
    }
  };

  const handleSubscribeClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (unlockState !== "locked") {
      e.preventDefault();
      return;
    }

    setUnlockState("verifying");
    const totalMs = Math.max(1, Number(config.countdownSeconds) || 8) * 1000;
    const startTime = Date.now();
    setCountdownSec(Math.ceil(totalMs / 1000));
    setProgressPct(0);

    clearUnlockTimer();
    timerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, totalMs - elapsed);
      const pct = Math.min(100, (elapsed / totalMs) * 100);

      setProgressPct(pct);
      setCountdownSec(Math.ceil(remaining / 1000));

      if (remaining <= 0) {
        clearUnlockTimer();
        setUnlockState("unlocked");
      }
    }, 100);
  };

  const handleFinalDownload = () => {
    if (unlockState !== "unlocked" || !currentApp) return;
    const a = document.createElement("a");
    a.href = currentApp.downloadUrl;
    a.setAttribute("download", currentApp.fileName);
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener noreferrer");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const toggleFaq = (idx: number) => {
    setOpenFaqIndices((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const activeNav: ViewName =
    activeView === "details" || activeView === "unlock"
      ? "downloads"
      : activeView;

  const searchTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return q ? q.split(/\s+/).filter(Boolean) : [];
  }, [searchQuery]);

  const searchMatches = useMemo(() => {
    const matches: { app: AppItem; score: number; snippet: string }[] = [];

    config.APPS.forEach((app) => {
      if (!searchTokens.length) {
        matches.push({ app, score: 1, snippet: app.tagline });
        return;
      }

      const fields = [
        { weight: 10, text: app.name },
        { weight: 7, text: app.tagline },
        { weight: 6, text: app.version },
        { weight: 5, text: app.platform },
        { weight: 5, text: app.fileName },
        { weight: 4, text: app.overview },
        ...(app.features || []).map((t) => ({ weight: 4, text: t })),
        ...(app.changelog || []).map((t) => ({ weight: 3, text: t })),
        ...(app.installSteps || []).map((t) => ({ weight: 2, text: t })),
      ];

      let score = 0;
      let matchedCount = 0;
      let bestSnippet = app.tagline;
      let bestWeight = -1;

      searchTokens.forEach((tok) => {
        let hit = false;
        fields.forEach((f) => {
          if (tokenMatches(tok, f.text)) {
            hit = true;
            score += f.weight;
            if (f.weight > bestWeight) {
              bestWeight = f.weight;
              bestSnippet = f.text;
            }
          }
        });
        if (hit) matchedCount++;
      });

      if (matchedCount > 0) {
        matches.push({
          app,
          score: score + matchedCount * 5,
          snippet: bestSnippet,
        });
      }
    });

    matches.sort((a, b) => b.score - a.score);
    return matches;
  }, [searchTokens, config.APPS]);

  const renderProsePage = (pageKey: "about" | "eula" | "privacy" | "terms") => {
    const page = config.pages[pageKey];
    return (
      <section className="animate-view-fade">
        <div className="mx-auto max-w-[820px]">
          <div className="mb-7 flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div>
              <h1 className="text-[1.85rem] font-extrabold tracking-[-0.02em] text-white">
                {page.title}
              </h1>
              <p className="mt-1 text-[0.94rem] text-[#94a3b8]">
                {page.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo("home")}
              aria-label={`Close ${page.title}`}
              title="Close"
              className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#2b2d31] p-0 leading-none text-[#e2e8f0] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-white"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block shrink-0"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
            </button>
          </div>

          {page.sections.map((section, idx) => (
            <div key={idx} className="mb-6">
              <h2 className="mb-2 text-[1.18rem] font-extrabold text-white">
                {section.heading}
              </h2>
              <p className="mb-2.5 whitespace-pre-line text-[0.96rem] text-[#e2e8f0]">
                {section.body}
              </p>
            </div>
          ))}

          {pageKey === "about" && (
            <p className="mt-3.5">
              <a
                href={config.donationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.14)] px-[22px] py-3 text-[0.95rem] font-bold text-[#fbbf24] transition-all hover:bg-[rgba(245,158,11,0.24)] active:scale-[0.98]"
              >
                &#9829; Support {config.brandName} on Buy Me a Coffee
              </a>
            </p>
          )}
        </div>
      </section>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#111214] text-[#e2e8f0]">
      {/* ========================================================================
          STICKY HEADER & RESPONSIVE NAVIGATION
         ======================================================================== */}
      <header className="sticky top-0 z-[100] border-b border-white/[0.08] bg-[rgba(17,18,20,0.92)] backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-[1140px] items-center justify-between gap-4 px-5">
          <div className="flex min-w-0 items-center gap-6">
            <button
              type="button"
              onClick={() => navigateTo("home")}
              aria-label={`${config.brandName} Home`}
              className="inline-flex items-center gap-2.5 border-none bg-transparent p-0 text-[1.15rem] font-extrabold tracking-[0.05em] text-white"
            >
              <img
                src={config.logoUrl}
                alt={`${config.brandName} Logo`}
                className="block h-9 w-auto rounded-none border-none bg-transparent p-0"
                onError={(e) => {
                  e.currentTarget.src =
                    "https://placehold.co/80x80/111214/dc2626?text=DI";
                }}
              />
              <span>{config.brandName}</span>
            </button>

            <nav
              className="hidden items-center gap-1 md:flex"
              aria-label="Primary Navigation"
            >
              {(
                [
                  ["home", "Home"],
                  ["downloads", "Downloads"],
                  ["about", "About Us"],
                  ["eula", "EULA"],
                ] as const
              ).map(([view, label]) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => navigateTo(view)}
                  className={`rounded-[10px] border-none px-3.5 py-2 text-[0.92rem] font-semibold transition-colors ${
                    activeNav === view
                      ? "bg-[rgba(220,38,38,0.15)] text-[#ef4444]"
                      : "bg-transparent text-[#94a3b8] hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {/* Search Icon Button */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSearchOpen(true);
              }}
              aria-label="Search apps"
              title="Search apps"
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#2b2d31] text-[#e2e8f0] transition-colors hover:border-white/[0.16] hover:bg-[#35373c] hover:text-white"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            {/* Optional Donate Button (Hidden on small mobile) */}
            <a
              href={config.donationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-[7px] rounded-[10px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.14)] px-3.5 py-2 text-[0.86rem] font-bold text-[#fbbf24] transition-all hover:-translate-y-[1px] hover:bg-[rgba(245,158,11,0.24)] md:inline-flex"
            >
              <span>&#9829;</span>
              <span>Donate</span>
            </a>

            {/* Single Social Media Icon: YouTube */}
            <a
              href={config.youtubeChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${config.brandName} YouTube Channel`}
              title="YouTube"
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#2b2d31] text-[#e2e8f0] transition-colors hover:border-[#ff0033] hover:bg-[#ff0033] hover:text-white"
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
            </a>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-[38px] w-[38px] flex-col items-center justify-center gap-[5px] rounded-[10px] border border-white/[0.08] bg-[#2b2d31] text-white md:hidden"
            >
              <span
                className={`block h-[2px] w-[18px] rounded-[2px] bg-current transition-all duration-200 ${
                  mobileMenuOpen ? "translate-y-[7px] rotate-45" : ""
                }`}
              />
              <span
                className={`block h-[2px] w-[18px] rounded-[2px] bg-current transition-all duration-200 ${
                  mobileMenuOpen ? "opacity-0" : ""
                }`}
              />
              <span
                className={`block h-[2px] w-[18px] rounded-[2px] bg-current transition-all duration-200 ${
                  mobileMenuOpen ? "-translate-y-[7px] -rotate-45" : ""
                }`}
              />
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Drawer */}
        {mobileMenuOpen && (
          <div
            className="border-b border-white/[0.08] bg-[#1e1f22] px-5 pt-4 pb-5 md:hidden"
            aria-label="Mobile Navigation"
          >
            <div className="mb-3.5 flex flex-col gap-1.5">
              {(
                [
                  ["home", "Home"],
                  ["downloads", "Downloads"],
                  ["about", "About Us"],
                  ["eula", "EULA"],
                  ["privacy", "Privacy Policy"],
                  ["terms", "Terms of Service"],
                ] as const
              ).map(([view, label]) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => navigateTo(view)}
                  className={`w-full rounded-[10px] border-none px-3 py-2.5 text-left text-[0.95rem] font-semibold transition-colors ${
                    activeNav === view
                      ? "bg-[rgba(220,38,38,0.15)] text-[#ef4444]"
                      : "bg-transparent text-[#e2e8f0] hover:bg-[rgba(220,38,38,0.15)] hover:text-[#ef4444]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2.5 border-t border-white/[0.08] pt-3">
              <a
                href={config.donationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.14)] px-[22px] py-3 text-[0.95rem] font-bold text-[#fbbf24] transition-colors hover:bg-[rgba(245,158,11,0.24)]"
              >
                &#9829; Support {config.brandName} (Donate)
              </a>
              <a
                href={config.youtubeSubscribeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-white/[0.08] bg-[#2b2d31] px-[22px] py-3 text-[0.95rem] font-bold text-white transition-colors hover:border-white/[0.16] hover:bg-[#35373c]"
              >
                Subscribe on YouTube
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ========================================================================
          MAIN CONTENT VIEWS
         ======================================================================== */}
      <main className="mx-auto w-full max-w-[1140px] flex-1 px-5 pt-9 pb-[72px]">
        {/* 1. HOME VIEW */}
        {activeView === "home" && (
          <section className="animate-view-fade">
            {/* Top Donation Banner */}
            {config.home.showDonationBanner && (
              <div className="mb-11 flex flex-col items-center justify-center gap-3.5 rounded-[14px] border border-[rgba(245,158,11,0.35)] bg-[linear-gradient(135deg,rgba(220,38,38,0.16),rgba(245,158,11,0.14))] px-6 py-[22px] text-center">
                <div className="max-w-[680px]">
                  <h2 className="mb-1.5 text-[1.08rem] font-extrabold text-[#fbbf24]">
                    {config.home.donationBannerTitle}
                  </h2>
                  <p className="text-[0.92rem] text-[#e2e8f0]">
                    {config.home.donationBannerText}
                  </p>
                </div>
                <a
                  href={config.donationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.14)] px-[22px] py-3 text-[0.95rem] font-bold text-[#fbbf24] transition-all hover:bg-[rgba(245,158,11,0.24)] active:scale-[0.98]"
                >
                  &#9829; {config.home.donationBannerButton}
                </a>
              </div>
            )}

            {/* Official Brand Hero */}
            <div className="mx-auto mb-[60px] max-w-[720px] text-center">
              <h1 className="mb-3.5 text-[clamp(2.2rem,5vw,3.3rem)] leading-[1.15] font-extrabold tracking-[0.02em] text-white">
                {config.home.heroTitle}
              </h1>
              <p className="mx-auto mb-7 max-w-[580px] text-[1.05rem] text-[#94a3b8]">
                {config.home.heroSubtitle}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateTo("downloads")}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border-none bg-[#dc2626] px-[22px] py-3 text-[0.95rem] font-bold text-white transition-all hover:bg-[#b91c1c] active:scale-[0.98]"
                >
                  {config.home.heroPrimaryCta}
                </button>
                <a
                  href={config.youtubeChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-white/[0.08] bg-[#2b2d31] px-[22px] py-3 text-[0.95rem] font-bold text-white transition-all hover:border-white/[0.16] hover:bg-[#35373c] active:scale-[0.98]"
                >
                  {config.home.heroSecondaryCta}
                </a>
              </div>
            </div>

            {/* 3-Card Brand Highlights */}
            {config.home.highlights.length > 0 && (
              <div className="mb-16 grid grid-cols-1 gap-5 lg:grid-cols-3">
                {config.home.highlights.map((item, idx) => (
                  <article
                    key={idx}
                    className="rounded-[14px] border border-white/[0.08] bg-[#1e1f22] px-[22px] py-[26px]"
                  >
                    <div
                      className="mb-4 flex h-[42px] w-[42px] items-center justify-center rounded-[10px] bg-[rgba(220,38,38,0.15)] text-[#ef4444]"
                      aria-hidden="true"
                    >
                      {renderHighlightIcon(idx)}
                    </div>
                    <h3 className="mb-2 text-[1.06rem] font-bold text-white">
                      {item.title}
                    </h3>
                    <p className="text-[0.9rem] text-[#94a3b8]">
                      {item.description}
                    </p>
                  </article>
                ))}
              </div>
            )}

            {/* Interactive FAQ Accordion */}
            {config.home.faqs.length > 0 && (
              <div className="mx-auto max-w-[820px]">
                <h2 className="mb-6 text-center text-[1.55rem] font-extrabold text-white">
                  Frequently Asked Questions
                </h2>
                <div className="flex flex-col gap-3">
                  {config.home.faqs.map((item, idx) => {
                    const isOpen = !!openFaqIndices[idx];
                    return (
                      <div
                        key={idx}
                        className="overflow-hidden rounded-[10px] border border-white/[0.08] bg-[#1e1f22]"
                      >
                        <button
                          type="button"
                          onClick={() => toggleFaq(idx)}
                          className="flex w-full items-center justify-between gap-3 border-none bg-transparent px-5 py-4 text-left text-[0.96rem] font-bold text-white hover:bg-white/[0.03]"
                        >
                          <span>{item.question}</span>
                          <span
                            aria-hidden="true"
                            className={`inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center leading-none transition-transform duration-200 ${
                              isOpen
                                ? "rotate-45 text-[#ef4444]"
                                : "text-[#94a3b8]"
                            }`}
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="block shrink-0"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                          </span>
                        </button>
                        {isOpen && (
                          <div className="border-t border-white/[0.08] px-5 pt-3.5 pb-[18px] text-[0.92rem] text-[#94a3b8]">
                            {item.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 2. DOWNLOADS VIEW */}
        {activeView === "downloads" && (
          <section className="animate-view-fade">
            <div className="mb-7 flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <h1 className="text-[1.85rem] font-extrabold tracking-[-0.02em] text-white">
                  {config.downloadsPage.title}
                </h1>
                <p className="mt-1 text-[0.94rem] text-[#94a3b8]">
                  {config.downloadsPage.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo("home")}
                aria-label="Close Downloads"
                title="Close"
                className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#2b2d31] p-0 leading-none text-[#e2e8f0] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-white"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block shrink-0"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-[22px] sm:grid-cols-[repeat(auto-fill,minmax(310px,1fr))]">
              {config.APPS.map((app) => (
                <article
                  key={app.id}
                  onClick={() => openAppDetails(app.id)}
                  className="flex cursor-pointer flex-col gap-4 rounded-[14px] border border-white/[0.08] bg-[#1e1f22] p-6 transition-all hover:-translate-y-[3px] hover:border-[rgba(220,38,38,0.5)] hover:bg-[#2b2d31]"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#111214] p-1.5">
                      <img
                        src={app.icon}
                        alt={`${app.name} Icon`}
                        className="block h-full w-full object-contain"
                        onError={(e) => {
                          e.currentTarget.src =
                            "https://placehold.co/96x96/111214/dc2626?text=APP";
                        }}
                      />
                    </div>
                    <div>
                      <div className="mb-1 text-[1.14rem] font-extrabold text-white">
                        {app.name}
                      </div>
                      <span className="inline-block rounded-full border border-[rgba(220,38,38,0.35)] bg-[rgba(220,38,38,0.15)] px-2.5 py-[2px] text-[0.75rem] font-bold text-[#fca5a5]">
                        {app.version}
                      </span>
                    </div>
                  </div>
                  <p className="flex-1 text-[0.9rem] text-[#94a3b8]">
                    {app.tagline}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 text-[0.82rem] text-[#94a3b8]">
                    <span>{app.size}</span>
                    <span>&bull;</span>
                    <span>{app.platform}</span>
                    {app.screenshots && app.screenshots.length > 0 && (
                      <>
                        <span>&bull;</span>
                        <span>
                          {app.screenshots.length}{" "}
                          {app.screenshots.length === 1
                            ? "Screenshot"
                            : "Screenshots"}
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openAppDetails(app.id);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-[10px] border-none bg-[#dc2626] px-[22px] py-3 text-[0.95rem] font-bold text-white transition-all hover:bg-[#b91c1c] active:scale-[0.98]"
                  >
                    View Details &amp; Download
                  </button>
                </article>
              ))}

              {config.downloadsPage.showComingSoon && (
                <div className="flex min-h-[230px] flex-col items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-dashed border-white/[0.16] bg-[rgba(30,31,34,0.45)] px-6 py-8 text-center">
                  <h3 className="text-[1.02rem] font-bold text-[#e2e8f0]">
                    {config.downloadsPage.comingSoonTitle}
                  </h3>
                  <p className="max-w-[240px] text-[0.86rem] text-[#94a3b8]">
                    {config.downloadsPage.comingSoonText}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 3. APP DETAILS VIEW (Unboxed, High-Contrast, Screenshots Section, Bottom Download) */}
        {activeView === "details" && currentApp && (
          <section className="animate-view-fade">
            <div className="mx-auto max-w-[820px]">
              <div className="mb-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => navigateTo("downloads")}
                  aria-label="Close App Details"
                  title="Close"
                  className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#2b2d31] p-0 leading-none text-[#e2e8f0] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-white"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block shrink-0"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>

              <div className="flex flex-col items-start gap-5 border-b border-white/[0.08] pb-6 md:flex-row">
                <img
                  src={currentApp.icon}
                  alt={`${currentApp.name} Icon`}
                  className="block h-[68px] w-[68px] shrink-0 object-contain"
                  onError={(e) => {
                    e.currentTarget.src =
                      "https://placehold.co/96x96/111214/dc2626?text=APP";
                  }}
                />
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-3">
                    <h1 className="text-[1.9rem] leading-[1.2] font-extrabold text-white">
                      {currentApp.name}
                    </h1>
                    <span className="inline-block rounded-full border border-[rgba(220,38,38,0.35)] bg-[rgba(220,38,38,0.15)] px-2.5 py-[2px] text-[0.75rem] font-bold text-[#fca5a5]">
                      {currentApp.version}
                    </span>
                  </div>
                  <p className="mb-3 text-[1rem] text-[#e2e8f0]">
                    {currentApp.tagline}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 text-[0.86rem] text-[#94a3b8]">
                    <span>{currentApp.size}</span>
                    <span>&bull;</span>
                    <span>{currentApp.platform}</span>
                    <span>&bull;</span>
                    <span>{currentApp.license}</span>
                    <span>&bull;</span>
                    <span>{currentApp.fileName}</span>
                  </div>
                </div>
              </div>

              <div className="border-b border-white/[0.08] py-[26px]">
                <h2 className="mb-3 text-[1.2rem] font-extrabold text-white">
                  Overview
                </h2>
                <p className="whitespace-pre-line text-[0.98rem] leading-[1.72] text-[#e2e8f0]">
                  {currentApp.overview}
                </p>
              </div>

              {/* APP SCREENSHOTS SECTION */}
              <div className="border-b border-white/[0.08] py-[26px]">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[1.2rem] font-extrabold text-white">
                    App Screenshots
                  </h2>
                  {currentApp.screenshots && currentApp.screenshots.length > 0 && (
                    <span className="text-[0.82rem] text-[#94a3b8]">
                      Click any screenshot to view full size (
                      {currentApp.screenshots.length})
                    </span>
                  )}
                </div>

                {currentApp.screenshots && currentApp.screenshots.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {currentApp.screenshots.map((shot, idx) => (
                      <figure
                        key={`${shot.url}-${idx}`}
                        className="group overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#1e1f22] transition-colors hover:border-[rgba(220,38,38,0.5)]"
                      >
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          aria-label={`View screenshot ${idx + 1}${
                            shot.caption ? `: ${shot.caption}` : ""
                          }`}
                          className="relative block aspect-video w-full overflow-hidden border-none bg-[#111214] p-0 text-left"
                        >
                          <img
                            src={shot.url}
                            alt={
                              shot.caption ||
                              `${currentApp.name} Screenshot ${idx + 1}`
                            }
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            onError={(e) => {
                              e.currentTarget.src =
                                "https://placehold.co/800x450/1e1f22/94a3b8?text=Screenshot+Unavailable";
                            }}
                          />
                          <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-[8px] border border-white/[0.14] bg-black/70 px-2.5 py-1 text-[0.75rem] font-semibold text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <polyline points="15 3 21 3 21 9" />
                              <polyline points="9 21 3 21 3 15" />
                              <line x1="21" y1="3" x2="14" y2="10" />
                              <line x1="3" y1="21" x2="10" y2="14" />
                            </svg>
                            Expand
                          </span>
                        </button>
                        {shot.caption && (
                          <figcaption className="border-t border-white/[0.06] px-3.5 py-2.5 text-[0.84rem] leading-snug text-[#94a3b8]">
                            {shot.caption}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-[12px] border border-dashed border-white/[0.12] bg-[#1e1f22]/60 px-5 py-7 text-center text-[0.9rem] text-[#94a3b8]">
                    No screenshots added for this app yet. You can upload or link
                    screenshots from{" "}
                    <a
                      href="./admin.html"
                      className="font-bold text-[#ef4444] underline"
                    >
                      admin.html
                    </a>
                    .
                  </div>
                )}
              </div>

              <div className="border-b border-white/[0.08] py-[26px]">
                <h2 className="mb-3 text-[1.2rem] font-extrabold text-white">
                  Key Features
                </h2>
                <ul className="flex list-none flex-col gap-2.5">
                  {currentApp.features.map((f, idx) => (
                    <li
                      key={idx}
                      className="relative pl-5 text-[0.96rem] leading-[1.65] text-[#e2e8f0]"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 left-0 text-[1.15rem] leading-[1.45] font-black text-[#ef4444]"
                      >
                        •
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-b border-white/[0.08] py-[26px]">
                <h2 className="mb-3 text-[1.2rem] font-extrabold text-white">
                  Changelog ({currentApp.version})
                </h2>
                <ul className="flex list-none flex-col gap-2.5">
                  {currentApp.changelog.map((c, idx) => (
                    <li
                      key={idx}
                      className="relative pl-5 text-[0.96rem] leading-[1.65] text-[#e2e8f0]"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 left-0 text-[1.15rem] leading-[1.45] font-black text-[#ef4444]"
                      >
                        •
                      </span>
                      {c}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-b border-white/[0.08] py-[26px]">
                <h2 className="mb-3 text-[1.2rem] font-extrabold text-white">
                  Installation Guide
                </h2>
                <ol className="flex list-decimal flex-col gap-2.5 pl-[22px]">
                  {currentApp.installSteps.map((s, idx) => (
                    <li
                      key={idx}
                      className="text-[0.96rem] leading-[1.65] text-[#e2e8f0]"
                    >
                      {s}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="pt-[30px]">
                <h2 className="mb-2 text-[1.25rem] font-extrabold text-white">
                  Ready to Download
                </h2>
                <p className="mb-[18px] text-[0.92rem] text-[#94a3b8]">
                  By downloading this software, you agree to the{" "}
                  <button
                    type="button"
                    onClick={() => navigateTo("eula")}
                    className="border-none bg-transparent p-0 font-bold text-[#ef4444] underline"
                  >
                    End User License Agreement (EULA)
                  </button>
                  .
                </p>
                <div className="mb-3.5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openUnlockView(currentApp.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-[10px] border-none bg-[#dc2626] px-[22px] py-3 text-[0.95rem] font-bold text-white transition-all hover:bg-[#b91c1c] active:scale-[0.98]"
                  >
                    Download {currentApp.name} ({currentApp.version})
                  </button>
                  <a
                    href={config.donationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.14)] px-[22px] py-3 text-[0.95rem] font-bold text-[#fbbf24] transition-all hover:bg-[rgba(245,158,11,0.24)] active:scale-[0.98]"
                  >
                    &#9829; Support {config.brandName} (Optional)
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 4. UNLOCK YOUR DOWNLOAD VIEW */}
        {activeView === "unlock" && currentApp && (
          <section className="animate-view-fade">
            <div className="mx-auto max-w-[500px]">
              <div className="mb-5 flex justify-end">
                <button
                  type="button"
                  onClick={handleCloseUnlock}
                  aria-label="Close Unlock Screen"
                  title="Close"
                  className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#2b2d31] p-0 leading-none text-[#e2e8f0] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-white"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block shrink-0"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>

              <div className="relative overflow-hidden rounded-[18px] border border-white/[0.08] bg-[#1e1f22] px-[26px] py-[30px] shadow-[0_20px_44px_-14px_rgba(0,0,0,0.65)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 left-0 h-[3px] bg-[linear-gradient(90deg,#ff0033,#f59e0b,#23a55a)]"
                />

                <div className="mb-5 text-center">
                  <h1 className="mb-1.5 text-[1.5rem] font-extrabold text-white">
                    Unlock Your Download
                  </h1>
                  <p className="text-[0.9rem] text-[#94a3b8]">
                    Subscribe to {config.brandName} on YouTube to unlock your
                    direct download.
                  </p>
                </div>

                <div className="mb-5 flex items-center gap-3.5 rounded-[10px] border border-white/[0.08] bg-[#2b2d31] p-3.5">
                  <img
                    src={currentApp.icon}
                    alt={`${currentApp.name} Icon`}
                    className="h-11 w-11 shrink-0 object-contain"
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://placehold.co/80x80/111214/dc2626?text=APP";
                    }}
                  />
                  <div>
                    <div className="text-[0.96rem] font-bold text-white">
                      {currentApp.name} {currentApp.version}
                    </div>
                    <div className="text-[0.8rem] text-[#94a3b8]">
                      {currentApp.fileName} &bull; {currentApp.size}
                    </div>
                  </div>
                </div>

                {unlockState === "verifying" && (
                  <div
                    className="mb-4 rounded-[10px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.09)] p-3.5"
                    aria-live="polite"
                  >
                    <div className="mb-2 flex items-center justify-between text-[0.86rem] text-[#fbbf24]">
                      <span>Verifying subscription...</span>
                      <strong>{countdownSec}s</strong>
                    </div>
                    <div className="h-[7px] w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-[linear-gradient(90deg,#f59e0b,#23a55a)] transition-[width] duration-100 ease-linear"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <a
                  href={config.youtubeSubscribeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleSubscribeClick}
                  aria-disabled={unlockState !== "locked"}
                  className={`mb-3.5 inline-flex w-full items-center justify-center gap-2 rounded-[10px] px-[22px] py-3 text-[0.95rem] font-bold transition-all ${
                    unlockState === "unlocked"
                      ? "cursor-default border border-[rgba(35,165,90,0.4)] bg-[rgba(35,165,90,0.16)] text-[#4ade80]"
                      : unlockState === "verifying"
                      ? "pointer-events-none border-none bg-[#ff0033] text-white opacity-55"
                      : "border-none bg-[#ff0033] text-white hover:bg-[#d9002b] active:scale-[0.98]"
                  }`}
                >
                  {unlockState === "locked" && "Step 1: Subscribe on YouTube"}
                  {unlockState === "verifying" && "Verifying Subscription..."}
                  {unlockState === "unlocked" && "Step 1 Complete — Subscribed"}
                </a>

                {/* Optional Donation Card right before Step 2 */}
                <div className="mb-3.5 rounded-[10px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.14)] px-4 py-3.5 text-center">
                  <span className="mb-1 inline-block text-[0.7rem] font-extrabold tracking-[0.05em] text-[#fbbf24] uppercase">
                    100% Optional
                  </span>
                  <p className="mb-2.5 text-[0.84rem] text-[#e2e8f0]">
                    Enjoying {config.brandName}&apos;s free tools? Consider
                    supporting development—never required to download.
                  </p>
                  <a
                    href={config.donationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] border border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.14)] px-4 py-2.5 text-[0.88rem] font-bold text-[#fbbf24] transition-colors hover:bg-[rgba(245,158,11,0.24)]"
                  >
                    &#9829; Donate to {config.brandName}
                  </a>
                </div>

                <button
                  type="button"
                  disabled={unlockState !== "unlocked"}
                  onClick={handleFinalDownload}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-[10px] px-[22px] py-3 text-[0.95rem] font-bold transition-all ${
                    unlockState === "unlocked"
                      ? "cursor-pointer border border-[#23a55a] bg-[#23a55a] text-white hover:bg-[#1d8a4b] active:scale-[0.98]"
                      : "cursor-not-allowed border border-white/[0.08] bg-[#2b2d31] text-[#94a3b8] opacity-55"
                  }`}
                >
                  {unlockState === "unlocked"
                    ? "Download File Now"
                    : "Step 2: Download File Now"}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 5. ABOUT US VIEW */}
        {activeView === "about" && renderProsePage("about")}

        {/* 6. EULA VIEW */}
        {activeView === "eula" && renderProsePage("eula")}

        {/* 7. PRIVACY POLICY VIEW */}
        {activeView === "privacy" && renderProsePage("privacy")}

        {/* 8. TERMS OF SERVICE VIEW */}
        {activeView === "terms" && renderProsePage("terms")}
      </main>

      {/* ========================================================================
          3-COLUMN FOOTER
         ======================================================================== */}
      <footer className="border-t border-white/[0.08] bg-[#1e1f22] px-5 pt-11 pb-6">
        <div className="mx-auto max-w-[1140px]">
          <div className="grid grid-cols-1 gap-8 border-b border-white/[0.08] pb-7 lg:grid-cols-[1.5fr_1fr_1fr]">
            <div>
              <div className="mb-2 text-[1.08rem] font-extrabold tracking-[0.04em] text-white">
                {config.brandName}
              </div>
              <p className="max-w-[320px] text-[0.88rem] text-[#94a3b8]">
                {config.footerDescription}
              </p>
            </div>

            <div>
              <h4 className="mb-3 text-[0.9rem] font-bold text-white">
                Quick Links
              </h4>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => navigateTo("home")}
                  className="border-none bg-transparent p-0 text-left text-[0.88rem] text-[#94a3b8] hover:text-white"
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo("downloads")}
                  className="border-none bg-transparent p-0 text-left text-[0.88rem] text-[#94a3b8] hover:text-white"
                >
                  Downloads
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo("about")}
                  className="border-none bg-transparent p-0 text-left text-[0.88rem] text-[#94a3b8] hover:text-white"
                >
                  About Us
                </button>
                <a
                  href={config.donationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-left text-[0.88rem] text-[#94a3b8] hover:text-white"
                >
                  Donate
                </a>
                <a
                  href="./admin.html"
                  className="text-left text-[0.88rem] text-[#94a3b8] hover:text-white"
                >
                  Admin Editor
                </a>
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-[0.9rem] font-bold text-white">Legal</h4>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => navigateTo("eula")}
                  className="border-none bg-transparent p-0 text-left text-[0.88rem] text-[#94a3b8] hover:text-white"
                >
                  EULA
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo("privacy")}
                  className="border-none bg-transparent p-0 text-left text-[0.88rem] text-[#94a3b8] hover:text-white"
                >
                  Privacy Policy
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo("terms")}
                  className="border-none bg-transparent p-0 text-left text-[0.88rem] text-[#94a3b8] hover:text-white"
                >
                  Terms of Service
                </button>
              </div>
            </div>
          </div>

          <div className="pt-5 text-center text-[0.84rem] text-[#94a3b8]">
            {config.copyrightText}
          </div>
        </div>
      </footer>

      {/* ========================================================================
          SCREENSHOT LIGHTBOX MODAL
         ======================================================================== */}
      {lightboxIndex !== null &&
        currentApp &&
        currentApp.screenshots &&
        currentApp.screenshots[lightboxIndex] && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="App Screenshot Preview"
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxIndex(null);
            }}
            className="fixed inset-0 z-[600] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          >
            <div className="relative flex w-full max-w-[1040px] flex-col overflow-hidden rounded-[18px] border border-white/[0.14] bg-[#1e1f22] shadow-[0_24px_64px_rgba(0,0,0,0.8)]">
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#2b2d31] px-4 py-3">
                <div className="flex items-center gap-2.5 text-[0.9rem] font-bold text-white">
                  <span>{currentApp.name}</span>
                  <span className="rounded-full border border-white/[0.12] bg-white/[0.06] px-2.5 py-0.5 text-[0.76rem] text-[#94a3b8]">
                    {lightboxIndex + 1} / {currentApp.screenshots.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="Close Screenshot Preview"
                  title="Close"
                  className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#1e1f22] p-0 leading-none text-[#e2e8f0] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-white"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block shrink-0"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>

              <div className="relative flex min-h-[240px] max-h-[75vh] items-center justify-center bg-[#111214]">
                {currentApp.screenshots.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxIndex(
                        (lightboxIndex - 1 + currentApp.screenshots.length) %
                          currentApp.screenshots.length
                      );
                    }}
                    aria-label="Previous screenshot"
                    className="absolute top-1/2 left-3.5 z-20 inline-flex h-[42px] w-[42px] -translate-y-1/2 items-center justify-center rounded-full border border-white/[0.22] bg-[#111214]/80 p-0 leading-none text-white shadow-lg transition-colors hover:border-[#dc2626] hover:bg-[#dc2626]"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block shrink-0"><polyline points="15 18 9 12 15 6" /></svg>
                  </button>
                )}

                <img
                  src={currentApp.screenshots[lightboxIndex].url}
                  alt={
                    currentApp.screenshots[lightboxIndex].caption ||
                    `${currentApp.name} Screenshot ${lightboxIndex + 1}`
                  }
                  className="relative z-[1] max-h-[75vh] w-full object-contain"
                />

                {currentApp.screenshots.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxIndex(
                        (lightboxIndex + 1) % currentApp.screenshots.length
                      );
                    }}
                    aria-label="Next screenshot"
                    className="absolute top-1/2 right-3.5 z-20 inline-flex h-[42px] w-[42px] -translate-y-1/2 items-center justify-center rounded-full border border-white/[0.22] bg-[#111214]/80 p-0 leading-none text-white shadow-lg transition-colors hover:border-[#dc2626] hover:bg-[#dc2626]"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block shrink-0"><polyline points="9 18 15 12 9 6" /></svg>
                  </button>
                )}
              </div>

              {currentApp.screenshots[lightboxIndex].caption && (
                <div className="border-t border-white/[0.08] bg-[#1e1f22] px-5 py-3 text-center text-[0.9rem] text-[#e2e8f0]">
                  {currentApp.screenshots[lightboxIndex].caption}
                </div>
              )}
            </div>
          </div>
        )}

      {/* ========================================================================
          TOP SEARCH POPUP OVERLAY
         ======================================================================== */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="search-input"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSearchOpen(false);
          }}
          className="fixed inset-0 z-[500] flex items-start justify-center bg-black/72 px-4 py-5 backdrop-blur-sm"
        >
          <div className="mt-5 w-full max-w-[660px] overflow-hidden rounded-[18px] border border-white/[0.16] bg-[#1e1f22] shadow-[0_20px_44px_-14px_rgba(0,0,0,0.65)]">
            <div className="flex items-center gap-2.5 border-b border-white/[0.08] bg-[#2b2d31] px-4 py-3.5">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                ref={searchInputRef}
                id="search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search apps, features, versions, or details..."
                autoComplete="off"
                spellCheck={false}
                className="min-w-0 flex-1 border-none bg-transparent text-[1rem] text-white outline-none placeholder:text-[#94a3b8]"
              />
              {searchQuery.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    searchInputRef.current?.focus();
                  }}
                  className="inline-flex items-center rounded-full border-none bg-white/[0.08] px-2.5 py-[5px] text-[0.78rem] font-bold text-[#e2e8f0]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close Search"
                title="Close"
                className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#2b2d31] p-0 leading-none text-[#e2e8f0] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-white"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block shrink-0"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>

            <div
              className="max-h-[min(62vh,460px)] overflow-y-auto p-3"
              aria-live="polite"
            >
              {searchMatches.length === 0 ? (
                <div className="px-4 py-7 text-center text-[#94a3b8]">
                  <p>No matching apps found for &quot;{searchQuery}&quot;.</p>
                </div>
              ) : (
                <>
                  <div className="px-2.5 pt-1 pb-2.5 text-[0.74rem] font-bold tracking-[0.05em] text-[#94a3b8] uppercase">
                    {searchTokens.length > 0
                      ? `Matching Results (${searchMatches.length})`
                      : "Available Apps"}
                  </div>
                  {searchMatches.map(({ app, snippet }) => {
                    const truncated =
                      snippet.length > 130
                        ? `${snippet.slice(0, 127)}...`
                        : snippet;
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          openAppDetails(app.id);
                        }}
                        className="flex w-full items-start gap-3.5 rounded-[10px] border border-transparent bg-transparent px-3.5 py-3 text-left text-[#e2e8f0] hover:border-[rgba(220,38,38,0.45)] hover:bg-[#2b2d31]"
                      >
                        <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] border border-white/[0.08] bg-[#111214] p-[5px]">
                          <img
                            src={app.icon}
                            alt={app.name}
                            className="h-full w-full object-contain"
                            onError={(e) => {
                              e.currentTarget.src =
                                "https://placehold.co/80x80/111214/dc2626?text=APP";
                            }}
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="text-[0.96rem] font-bold text-white">
                              {app.name}
                            </span>
                            <span className="inline-block rounded-full border border-[rgba(220,38,38,0.35)] bg-[rgba(220,38,38,0.15)] px-2.5 py-[2px] text-[0.75rem] font-bold text-[#fca5a5]">
                              {app.version}
                            </span>
                          </div>
                          <p className="text-[0.84rem] text-[#94a3b8]">
                            {searchTokens.length > 0
                              ? renderHighlightedText(truncated, searchTokens)
                              : truncated}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
