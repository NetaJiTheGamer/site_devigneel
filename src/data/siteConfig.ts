export interface AppScreenshot {
  url: string;
  caption?: string;
}

export interface AppItem {
  id: string;
  name: string;
  version: string;
  size: string;
  platform: string;
  license: string;
  icon: string;
  fileName: string;
  downloadUrl: string;
  tagline: string;
  overview: string;
  screenshots: AppScreenshot[];
  features: string[];
  changelog: string[];
  installSteps: string[];
}

export interface HighlightItem {
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ProseSection {
  heading: string;
  body: string;
}

export interface ProsePageConfig {
  title: string;
  subtitle: string;
  sections: ProseSection[];
}

export interface SiteConfig {
  brandName: string;
  logoUrl: string;
  youtubeChannelUrl: string;
  youtubeSubscribeUrl: string;
  donationUrl: string;
  countdownSeconds: number;
  footerDescription: string;
  copyrightText: string;
  home: {
    showDonationBanner: boolean;
    donationBannerTitle: string;
    donationBannerText: string;
    donationBannerButton: string;
    heroTitle: string;
    heroSubtitle: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    highlights: HighlightItem[];
    faqs: FaqItem[];
  };
  downloadsPage: {
    title: string;
    subtitle: string;
    showComingSoon: boolean;
    comingSoonTitle: string;
    comingSoonText: string;
  };
  APPS: AppItem[];
  pages: {
    about: ProsePageConfig;
    eula: ProsePageConfig;
    privacy: ProsePageConfig;
    terms: ProsePageConfig;
  };
}

export const SITE_CONFIG_STORAGE_KEY = "devigneel_site_config_v1";

export const SITE_ASSETS = {
  logo: "/assets/aistudio/logo_93deec6c.png",
  orb: "/assets/aistudio/orb_e9beae10.png",
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandName: "DEVIGNEEL",
  logoUrl: SITE_ASSETS.logo,
  youtubeChannelUrl: "https://www.youtube.com/@DEVIGNEEL",
  youtubeSubscribeUrl: "https://www.youtube.com/@DEVIGNEEL?sub_confirmation=1",
  donationUrl: "https://buymeacoffee.com/devigneel",
  countdownSeconds: 8,
  footerDescription:
    "Lightweight desktop utilities, clean portable builds, and community-driven tools.",
  copyrightText: "© 2026 DEVIGNEEL. All rights reserved.",
  home: {
    showDonationBanner: true,
    donationBannerTitle: "Keep DEVIGNEEL Going & 100% Free",
    donationBannerText:
      "All DEVIGNEEL utilities are built and maintained for free. If our tools help you, please consider donating to support future updates.",
    donationBannerButton: "Donate to DEVIGNEEL",
    heroTitle: "DEVIGNEEL",
    heroSubtitle:
      "Independent desktop utilities, clean portable builds, and community-driven software tools engineered for speed, simplicity, and reliability.",
    heroPrimaryCta: "Browse Downloads",
    heroSecondaryCta: "Visit YouTube",
    highlights: [
      {
        title: "Lightweight & Fast",
        description:
          "Designed to stay lean on CPU and memory so every utility runs smoothly alongside your daily apps and games.",
      },
      {
        title: "Clean & Transparent",
        description:
          "Straightforward portable releases with zero bloatware, clear changelogs, and simple step-by-step setup instructions.",
      },
      {
        title: "Community Driven",
        description:
          "Built with feedback from viewers and users. Follow our YouTube channel for guides, demos, and upcoming tools.",
      },
    ],
    faqs: [
      {
        question: "Are DEVIGNEEL apps free to download?",
        answer:
          "Yes. All software listed in our Downloads section is free to download. Donations are completely optional and help fund ongoing development.",
      },
      {
        question: "How do I download an app from DEVIGNEEL?",
        answer:
          "Open the Downloads page, select your desired app to review its details and installation steps, click the Download button at the bottom, and complete the quick YouTube subscribe step to unlock your file.",
      },
      {
        question: "Do I need to install anything complicated?",
        answer:
          "Most DEVIGNEEL utilities are portable ZIP releases—simply extract the archive and run the executable following the instructions on the app's details page.",
      },
    ],
  },
  downloadsPage: {
    title: "Downloads",
    subtitle:
      "Select an app to view full details, changelog, and download options.",
    showComingSoon: true,
    comingSoonTitle: "More Apps Coming Soon",
    comingSoonText:
      "New lightweight utilities from DEVIGNEEL will appear here as they are released.",
  },
  APPS: [
    {
      id: "discord-quest-helper",
      name: "DiscordQuestHelper",
      version: "v2.4.0",
      size: "14.2 MB",
      platform: "Windows 10 / 11",
      license: "Freeware",
      icon: SITE_ASSETS.orb,
      fileName: "DiscordQuestHelper-v2.4.0.zip",
      downloadUrl:
        "https://www.mediafire.com/file/74m6rf0mjmtiqdl/v2.4.0_DiscordQuestHelper-Windows.rar/file",
      tagline:
        "Lightweight portable Windows utility to track and manage active quests effortlessly.",
      overview:
        "DiscordQuestHelper is a clean, lightweight Windows utility built by DEVIGNEEL to help you detect, monitor, and manage active quests smoothly in the background with minimal system overhead.",
      screenshots: [
        {
          url: "/assets/screenshots/dqh-dashboard.svg",
          caption:
            "Active Quests dashboard with automatic detection and low resource footprint.",
        },
        {
          url: "/assets/screenshots/dqh-progress.svg",
          caption:
            "Real-time completion progress, Windows toast alerts, and quick system tray preferences.",
        },
      ],
      features: [
        "Automatic detection of active quests and available rewards.",
        "Ultra-low CPU and RAM footprint for smooth background operation.",
        "Real-time progress tracking with instant completion notifications.",
        "Portable ZIP package — extract and run with no installer required.",
        "Quiet system tray mode that stays out of your way while gaming.",
      ],
      changelog: [
        "Improved automatic detection for newly released video and playtime quests.",
        "Reduced background memory usage by 30% for smoother performance.",
        "Added desktop toast notifications when a reward is ready to claim.",
        "Fixed minor UI scaling issues on high-DPI Windows 11 displays.",
      ],
      installSteps: [
        "Download DiscordQuestHelper-v2.4.0.zip using the download button below.",
        "Extract the ZIP archive into a dedicated folder on your PC.",
        "Launch DiscordQuestHelper.exe to start tracking your active quests.",
      ],
    },
  ],
  pages: {
    about: {
      title: "About Us",
      subtitle: "Learn more about DEVIGNEEL and our software philosophy.",
      sections: [
        {
          heading: "Our Mission",
          body: "DEVIGNEEL is an independent software project focused on building clean, lightweight, and practical desktop utilities. We believe everyday tools should be fast, transparent, and easy to use without bloated installers.",
        },
        {
          heading: "How We Build",
          body: "Every release is packaged cleanly with clear version numbers, changelogs, and straightforward installation guides. We share walkthroughs and updates directly on our YouTube channel so users always know how each tool works.",
        },
        {
          heading: "Community Support",
          body: "Our tools are free for everyone. Optional community donations help cover hosting, testing, and ongoing development of new apps.",
        },
      ],
    },
    eula: {
      title: "End User License Agreement (EULA)",
      subtitle:
        "Please read these license terms carefully before using DEVIGNEEL software.",
      sections: [
        {
          heading: "1. License Grant",
          body: "DEVIGNEEL grants you a revocable, non-exclusive, non-transferable, limited license to download, install, and use our freeware utilities strictly for personal, non-commercial use in accordance with this Agreement.",
        },
        {
          heading: "2. Restrictions",
          body: "You agree not to redistribute, sell, rent, lease, reverse-engineer, decompile, or re-upload DEVIGNEEL software packages under another name without prior written permission.",
        },
        {
          heading: "3. Intellectual Property",
          body: "All software, branding, icons, and documentation distributed on this website remain the intellectual property of DEVIGNEEL. This license does not transfer ownership of any copyrights or trademarks.",
        },
        {
          heading: "4. Updates & Modifications",
          body: "DEVIGNEEL may release updates, patches, or new versions at any time. Any updates provided to you are also governed by the terms of this Agreement.",
        },
        {
          heading: "5. No Warranty",
          body: 'All software is provided "AS IS" and "AS AVAILABLE" without warranty of any kind, express or implied. You assume full responsibility for selecting, installing, and using the software.',
        },
        {
          heading: "6. Limitation of Liability",
          body: "In no event shall DEVIGNEEL be liable for any indirect, incidental, special, or consequential damages arising out of or in connection with the use or inability to use the software.",
        },
        {
          heading: "7. Termination",
          body: "This license remains effective until terminated. Your rights under this Agreement will terminate automatically without notice if you fail to comply with any of its terms.",
        },
        {
          heading: "8. Contact & Governing Terms",
          body: "By downloading or running any DEVIGNEEL utility, you acknowledge that you have read and agreed to this Agreement. For updates and announcements, visit our official YouTube channel.",
        },
      ],
    },
    privacy: {
      title: "Privacy Policy",
      subtitle: "How DEVIGNEEL handles your privacy.",
      sections: [
        {
          heading: "1. No Personal Data Collection",
          body: "This website does not require user accounts, logins, or personal data submissions to browse or download software.",
        },
        {
          heading: "2. External Links",
          body: "Clicking external links such as YouTube or optional donation platforms will take you to third-party websites governed by their own privacy policies.",
        },
        {
          heading: "3. Policy Updates",
          body: "We may update this Privacy Policy periodically to reflect changes to our website or software offerings.",
        },
      ],
    },
    terms: {
      title: "Terms of Service",
      subtitle: "Rules and conditions for using the DEVIGNEEL website.",
      sections: [
        {
          heading: "1. Acceptance of Terms",
          body: "By accessing or using this website, you agree to comply with these Terms of Service and all applicable laws and regulations.",
        },
        {
          heading: "2. Voluntary Donations",
          body: "All donations made to DEVIGNEEL are strictly voluntary and non-refundable. Donations do not constitute a purchase of goods or guaranteed support.",
        },
        {
          heading: "3. Modifications",
          body: "DEVIGNEEL reserves the right to modify, suspend, or discontinue any part of the website or listed downloads at any time without prior notice.",
        },
      ],
    },
  },
};

export function mergeSiteConfig(raw: unknown): SiteConfig {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_SITE_CONFIG;
  }
  const obj = raw as Partial<SiteConfig>;

  const normalizeApp = (app: Partial<AppItem>, index: number): AppItem => ({
    id:
      typeof app.id === "string" && app.id.trim()
        ? app.id.trim()
        : `app-${index + 1}`,
    name: typeof app.name === "string" ? app.name : "Untitled App",
    version: typeof app.version === "string" ? app.version : "v1.0.0",
    size: typeof app.size === "string" ? app.size : "0 MB",
    platform: typeof app.platform === "string" ? app.platform : "Windows 10 / 11",
    license: typeof app.license === "string" ? app.license : "Freeware",
    icon:
      typeof app.icon === "string" && app.icon.trim()
        ? app.icon.trim()
        : SITE_ASSETS.orb,
    fileName: typeof app.fileName === "string" ? app.fileName : "download.zip",
    downloadUrl: typeof app.downloadUrl === "string" ? app.downloadUrl : "#",
    tagline: typeof app.tagline === "string" ? app.tagline : "",
    overview: typeof app.overview === "string" ? app.overview : "",
    screenshots: Array.isArray(app.screenshots)
      ? app.screenshots
          .filter(
            (s): s is AppScreenshot =>
              Boolean(s) && typeof s === "object" && typeof s.url === "string" && s.url.trim().length > 0
          )
          .map((s) => ({
            url: s.url.trim(),
            caption: typeof s.caption === "string" ? s.caption : "",
          }))
      : [],
    features: Array.isArray(app.features)
      ? app.features.filter((f): f is string => typeof f === "string")
      : [],
    changelog: Array.isArray(app.changelog)
      ? app.changelog.filter((c): c is string => typeof c === "string")
      : [],
    installSteps: Array.isArray(app.installSteps)
      ? app.installSteps.filter((s): s is string => typeof s === "string")
      : [],
  });

  const mergedApps = Array.isArray(obj.APPS)
    ? obj.APPS.map((a, idx) => normalizeApp(a, idx))
    : DEFAULT_SITE_CONFIG.APPS;

  return {
    brandName:
      typeof obj.brandName === "string" && obj.brandName.trim()
        ? obj.brandName
        : DEFAULT_SITE_CONFIG.brandName,
    logoUrl:
      typeof obj.logoUrl === "string" && obj.logoUrl.trim()
        ? obj.logoUrl
        : DEFAULT_SITE_CONFIG.logoUrl,
    youtubeChannelUrl:
      typeof obj.youtubeChannelUrl === "string"
        ? obj.youtubeChannelUrl
        : DEFAULT_SITE_CONFIG.youtubeChannelUrl,
    youtubeSubscribeUrl:
      typeof obj.youtubeSubscribeUrl === "string"
        ? obj.youtubeSubscribeUrl
        : DEFAULT_SITE_CONFIG.youtubeSubscribeUrl,
    donationUrl:
      typeof obj.donationUrl === "string"
        ? obj.donationUrl
        : DEFAULT_SITE_CONFIG.donationUrl,
    countdownSeconds:
      typeof obj.countdownSeconds === "number" && obj.countdownSeconds > 0
        ? obj.countdownSeconds
        : DEFAULT_SITE_CONFIG.countdownSeconds,
    footerDescription:
      typeof obj.footerDescription === "string"
        ? obj.footerDescription
        : DEFAULT_SITE_CONFIG.footerDescription,
    copyrightText:
      typeof obj.copyrightText === "string"
        ? obj.copyrightText
        : DEFAULT_SITE_CONFIG.copyrightText,
    home: {
      ...DEFAULT_SITE_CONFIG.home,
      ...(obj.home || {}),
      highlights: Array.isArray(obj.home?.highlights)
        ? obj.home.highlights
        : DEFAULT_SITE_CONFIG.home.highlights,
      faqs: Array.isArray(obj.home?.faqs)
        ? obj.home.faqs
        : DEFAULT_SITE_CONFIG.home.faqs,
    },
    downloadsPage: {
      ...DEFAULT_SITE_CONFIG.downloadsPage,
      ...(obj.downloadsPage || {}),
    },
    APPS: mergedApps,
    pages: {
      about: {
        ...DEFAULT_SITE_CONFIG.pages.about,
        ...(obj.pages?.about || {}),
        sections: Array.isArray(obj.pages?.about?.sections)
          ? obj.pages.about.sections
          : DEFAULT_SITE_CONFIG.pages.about.sections,
      },
      eula: {
        ...DEFAULT_SITE_CONFIG.pages.eula,
        ...(obj.pages?.eula || {}),
        sections: Array.isArray(obj.pages?.eula?.sections)
          ? obj.pages.eula.sections
          : DEFAULT_SITE_CONFIG.pages.eula.sections,
      },
      privacy: {
        ...DEFAULT_SITE_CONFIG.pages.privacy,
        ...(obj.pages?.privacy || {}),
        sections: Array.isArray(obj.pages?.privacy?.sections)
          ? obj.pages.privacy.sections
          : DEFAULT_SITE_CONFIG.pages.privacy.sections,
      },
      terms: {
        ...DEFAULT_SITE_CONFIG.pages.terms,
        ...(obj.pages?.terms || {}),
        sections: Array.isArray(obj.pages?.terms?.sections)
          ? obj.pages.terms.sections
          : DEFAULT_SITE_CONFIG.pages.terms.sections,
      },
    },
  };
}

export function loadStoredSiteConfig(): SiteConfig | null {
  try {
    const raw = window.localStorage.getItem(SITE_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    return mergeSiteConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}
