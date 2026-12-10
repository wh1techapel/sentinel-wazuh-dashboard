import { site } from "./site";
import type { Dictionary } from "./types";

/*
 * Voice, following the pattern studied on matoaka.tech (2026-11-11) in SENTINEL's own tone:
 * - Short titles (3–7 words). Hero sub-text of two sentences (about 20 words). Buttons of 1–2 words.
 * - Each section: one statement sentence, then one paragraph of about sixty words. Cards: a short claim plus
 *   one sentence of detail.
 * - Feature pages: claim, image, three paragraphs (about 30, 25 and 10 words), then the other features.
 * - "You", technical terms explained the first time they appear, no overclaiming.
 * Product facts must match id.ts and the documentation: SENTINEL neither detects nor blocks on its own,
 * JAGAD is rule-based, and the project is tested in a laboratory only.
 */
export const en: Dictionary = {
  notFound: {
    title: "Page not found",
    body: "This address does not match a page on this site. It may have moved, or the link may be incomplete.",
    home: "Back to home",
    docs: "Open the documentation",
  },

  meta: {
    title: "SENTINEL: security monitoring that is easy to understand, for Wazuh users",
    description:
      "SENTINEL turns Wazuh security alerts into one clear view: how serious it is, where it comes from, and what to check first. It runs on your own server.",
    ogTitle: "SENTINEL: Security, without the noise.",
  },

  statusLabels: {
    available: "Available",
    labTested: "Lab-tested",
    inDevelopment: "In development",
    planned: "Planned",
  },

  a11y: {
    skipToContent: "Skip to content",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    primaryNav: "Primary",
    home: "SENTINEL home",
    footerNav: "Footer",
    backToTop: "Back to top",
  },

  language: {
    label: "Language",
    names: { id: "Bahasa Indonesia", en: "English" },
  },

  nav: {
    items: [
      { kind: "section", label: "Video", id: "video" },
      { kind: "section", label: "How it works", id: "how-it-works" },
      { kind: "section", label: "Features", id: "features" },
      { kind: "section", label: "Who it's for", id: "who-its-for" },
      { kind: "section", label: "For School", id: "for-school" },
      { kind: "section", label: "FAQ", id: "faq" },
      { kind: "route", label: "Docs", href: "/en/docs" },
    ],
    cta: "Request a demo",
  },

  hero: {
    eyebrow: "SENTINEL — A security dashboard for Wazuh",
    titleLines: ["Security,", "without the noise."],
    lead: "Thousands of Wazuh security alerts, arranged in one view that is easy to read. You see what matters right away, without reading every record one by one.",
    points: [
      "Severity, attack sources and the latest events on one screen.",
      "Runs on your own server, with no cloud service.",
      "For schools, labs and small teams without a dedicated security team.",
    ],
    primaryCta: "Watch the film",
    secondaryCta: "How it works",
    partnership: {
      label: "SENTINEL and Wazuh",
      sentinelAlt: "SENTINEL",
      wazuhAlt: "Wazuh",
      note: "Built on Wazuh, the open-source security platform. SENTINEL is an independent project, not affiliated with Wazuh, Inc.",
    },
    school: { label: "A student project from", logoAlt: "SMK Telkom Purwokerto" },
  },

  film: {
    eyebrow: "Film",
    title: "Meet SENTINEL in 90 seconds.",
    body: "The problem we want to help with, then the real SENTINEL dashboard with demonstration data. Narrated in Indonesian, with English subtitles turned on.",
    playLabel: "Play the SENTINEL introduction film",
    videoLabel: "SENTINEL introduction film, 90 seconds, narrated in Indonesian",
    duration: "1 min 32 s",
    captionsNote: "Switch subtitles with the CC button in the player.",
    sourcesNote:
      "The BSSN figures and the Bank Jambi case are cited from public sources; SENTINEL has no connection to that case. The dashboard shows demonstration data.",
    transcript: {
      summary: "Read the English transcript",
      lines: [
        "In Indonesia, BSSN recorded hundreds of millions of traffic anomalies in 2023 and 2024. Throughout 2025, the number observed reached about 5.16 billion anomalies. Not all of them are cyberattacks.",
        "But the impact of cybercrime can be very real. The Bank Jambi account breach is one reminder.",
        "As network activity keeps flowing, how can we spot what looks suspicious more quickly, without checking every record one by one?",
        "Introducing SENTINEL. A security monitoring dashboard that helps present information in one clearer view.",
        "After you sign in, the Overview page shows a summary of activity and system status. From here, you can decide which parts need a closer look.",
        "When something unusual happens, SENTINEL helps you trace the available records, check the details, and understand the context worth reviewing. Through Security Alerts, alerts and supporting information are shown in a more structured way, so reviews can be more focused.",
        "JAGAD AI adds an overview of conditions based on programmed checks, to help you decide the next step of your analysis.",
        "Because security should be easier to understand, not overwhelming. SENTINEL. Security, Without the Noise.",
      ],
    },
  },

  why: {
    eyebrow: "Why SENTINEL",
    title: "Plenty of security data. Too little clarity.",
    statement: "The alerts that matter are easy to miss among thousands of routine records.",
    body: "Servers and network devices record what they do all day long. Wazuh reads those records and raises an alert when something looks suspicious, such as repeated sign-in attempts with the wrong password. But alerts keep coming, while schools, labs and small offices rarely have a dedicated security team. They need a view that answers right away: how serious it is, where it comes from, and what to check first.",
  },

  how: {
    eyebrow: "How it works",
    title: "Wazuh detects. SENTINEL makes it clear.",
    lead: "The two work as a pair on your own server.",
    steps: [
      {
        title: "Wazuh records",
        body: "Wazuh agents on your servers and devices send activity records to one central server. There, Wazuh flags the events that deserve attention.",
      },
      {
        title: "SENTINEL organizes",
        body: "Wazuh alerts are arranged on one screen: severity, where activity comes from on a map, and the latest events. The view refreshes on its own every few seconds.",
      },
      {
        title: "You decide",
        body: "Follow any alert down to its details, then choose the next step. SENTINEL never acts on its own; automated actions stay configured in Wazuh.",
      },
    ],
    video: {
      title: "SENTINEL Overview page",
      meta: "Demonstration data",
      label:
        "Recording of the SENTINEL dashboard with demonstration data: new alerts arrive on the Overview and the counters and threat map update; then the Security alerts list, the detail of a critical alert, and the Penyerang (attackers) view.",
      play: "Play the dashboard recording",
      pause: "Pause the dashboard recording",
      caption: "Recorded from the lab build. The interface uses Indonesian labels.",
      credits:
        "Demo footage with demonstration data, no real incidents · Alerts: Wazuh format · Map tiles: Esri, HERE, Garmin, © OpenStreetMap contributors · Technique IDs: MITRE ATT&CK® · Locations: fixed demo values (live installs: ip-api.com)",
    },
  },

  features: {
    eyebrow: "Features",
    title: "Everything you need to see, in one place.",
    lead: "The big picture first, then the details.",
    more: "Learn more",
    items: [
      {
        slug: "overview",
        group: "Monitor",
        title: "Overview",
        body: "One screen, the whole picture. Alert totals by severity, a map of where activity comes from, and the latest events, refreshed on their own every few seconds.",
      },
      {
        slug: "security-alerts",
        group: "Monitor",
        title: "Security Alerts",
        body: "Every alert, searchable. Each event shows its time, source, severity and description, with the original record when you open it.",
      },
      {
        slug: "attackers",
        group: "Investigate",
        title: "Penyerang (attackers)",
        body: "Who keeps trying. Activity is grouped by source address and linked to MITRE ATT&CK techniques, the common vocabulary of security practitioners.",
      },
      {
        slug: "jagad-ai",
        group: "Analyze",
        title: "JAGAD AI",
        body: "A rule-based summary. JAGAD calculates a risk score and suggests general hardening steps right in your browser, with no generative AI model.",
      },
      {
        slug: "reports",
        group: "Analyze",
        title: "Reports",
        body: "Ready to print and share. Summaries for 24 hours, 3 days or 7 days can be saved as PDF, and the data downloaded as CSV.",
      },
    ],
    docsCard: {
      title: "Technical documentation",
      body: "Installation, settings, and how every page works, for technical teams. Available in English and Indonesian.",
      label: "Open the docs",
    },
  },

  featurePages: {
    back: "Back",
    label: "Feature",
    others: "Other features",
    demo: "Request a demo",
    docs: "Technical documentation",
    pages: {
      overview: {
        title: "Overview",
        claim: "One screen, the whole picture.",
        description:
          "SENTINEL Overview: alert totals by severity, a map of where activity comes from, and the latest events on one screen.",
        paragraphs: [
          "The Overview is the first page after you sign in. Six numbers at the top show how many alerts there are, how many are critical, high and medium, and how many addresses and countries they come from.",
          "Below them, a map shows where activity heading for your server comes from, followed by the most active countries and addresses and the latest events. Everything refreshes on its own every few seconds.",
          "Every number and list can be clicked to open its details.",
        ],
        imageAlt:
          "SENTINEL Overview page with six summary numbers, a note about repeated alerts, a threat map with paths from several countries converging on the server in Purwokerto, and the side menu.",
        imageCaption: "Overview from the lab build, with demonstration data.",
      },
      "security-alerts": {
        title: "Security Alerts",
        claim: "Every alert, searchable.",
        description:
          "SENTINEL Security Alerts: a searchable list of every Wazuh alert, with its details and original record.",
        paragraphs: [
          "Security Alerts lists every loaded alert, newest first. Each row shows the time, source address and country, the targeted service, the Wazuh rule description, the severity, and the attack technique.",
          "Type a word such as “brute” or “ssh” in the search box, or use the quick buttons below it. Open a row to read the full details and the original record.",
          "Repeated routine alerts are summarized, so the important ones stay visible.",
        ],
        imageAlt:
          "Security Alerts page with search results for “brute” for the address 203.0.113.24, and a Log Detail panel showing the scenario, time, addresses, location, service, agent, rule ID and MITRE technique.",
        imageCaption: "Security Alerts from the lab build, with demonstration data.",
      },
      attackers: {
        title: "Penyerang (attackers)",
        claim: "Who keeps trying.",
        description:
          "SENTINEL Penyerang page: alerts grouped by source address, with each source's activity trail and attack techniques.",
        paragraphs: [
          "The Penyerang (attackers) page groups alerts by source address. The list shows the location, number of attacks, highest severity, targeted services, and when each source was last seen.",
          "Select an address to see its trail: when it first and last appeared, an activity chart, the services and devices it targeted, and its attack techniques in MITRE ATT&CK terms.",
          "Local events without a source address, such as sudo use, are not counted here.",
        ],
        imageAlt:
          "Penyerang page with a list of source addresses and their countries, and a detail panel for 203.0.113.24 in Frankfurt with the number of attacks, an activity chart, targeted services and attack techniques.",
        imageCaption: "Penyerang from the lab build, with demonstration data. The interface uses Indonesian labels.",
      },
      "jagad-ai": {
        title: "JAGAD AI",
        claim: "A rule-based summary.",
        description:
          "JAGAD AI in SENTINEL: a rule-based question-and-answer panel that summarizes alerts, calculates a risk score, and suggests hardening steps.",
        paragraphs: [
          "JAGAD (Jaringan Analisis Garda Ancaman Digital) is a question-and-answer panel that summarizes the loaded alerts: a risk score, attacks by service, source countries, MITRE techniques, the latest events, and hardening suggestions.",
          "JAGAD works with programmed rules, right in your browser. It uses no language model or outside AI service, reads nothing beyond what the dashboard has loaded, and takes no action.",
          "Treat JAGAD as a summary generator, not as an analyst.",
        ],
        imageAlt:
          "SENTINEL dashboard with the JAGAD panel open beside Security Alerts. JAGAD answers with a risk score of 73 out of 100, level critical, and explains that the score is calculated with programmed rules, not an AI model.",
        imageCaption: "JAGAD from the lab build, with demonstration data. JAGAD answers in Indonesian.",
      },
      reports: {
        title: "Reports",
        claim: "Ready to print and share.",
        description:
          "SENTINEL Reports: a one-page security summary for 24 hours, 3 days or 7 days, saved as PDF or CSV.",
        paragraphs: [
          "Reports (Laporan) builds a one-page security summary for the last 24 hours, 3 days or 7 days: an executive summary, totals by severity, an hourly trend, the most active addresses and countries, and the most frequent attack techniques.",
          "Save it as PDF with the Print button, or download every alert in it as CSV for a spreadsheet.",
          "Wazuh rotates its alert file daily, so a 3-day or 7-day report may only contain data since the last rotation, unless your Wazuh is configured otherwise.",
        ],
        imageAlt:
          "Reports page with the 24 jam, 3 hari and 7 hari options, the Buat ulang, Unduh CSV and Cetak/PDF buttons, and a 24-hour threat summary with an executive summary, summary numbers and an hourly trend chart.",
        imageCaption: "Reports from the documentation (an earlier lab build), with demonstration data.",
      },
    },
  },

  audience: {
    eyebrow: "Who it's for",
    title: "Made for schools, labs and small teams.",
    paragraphs: [
      "In a school lab, students can watch an attack exercise appear on screen, complete with its source and type. In a small office, one page shows what is failing, who is trying to get in, and whether it is getting worse. SENTINEL runs on your own server, next to Wazuh, with no cloud service; only the location of public IP addresses is looked up outside, for the map.",
      "For technical teams: SENTINEL reads the Wazuh alert file without changing it, and is built with React, Node.js, Express, Leaflet, nginx and Docker on Ubuntu Server. The source code and an automated installer are in the public repository.",
    ],
    status: {
      title: "Honest about where we are",
      body: "SENTINEL is in early development. It has been tested in our laboratory with real Wazuh alerts, but not yet in a production environment.",
    },
    links: [
      { label: "Read the installation guide", href: "/en/docs/installation" },
      { label: "See the release status", href: "/en/docs/status" },
    ],
  },

  forSchool: {
    eyebrow: "For School",
    title: "A safe lab to train as a security analyst.",
    lead: "SENTINEL for School is the education edition: a safe place to learn the work of a SOC (security operations center) inside the real SENTINEL, not a quiz or a set of lessons.",
    points: [
      {
        title: "Teacher and student accounts",
        body: "A teacher sets up a class, and each student gets their own SOC workspace. They practice in the same SENTINEL dashboard used in the real world.",
      },
      {
        title: "Synthetic attack exercises",
        body: "A teacher runs controlled “Attack Replay” exercises — recorded, synthetic attacks, not real network attacks. Wazuh turns them into alerts the students investigate: triage, cases and incident reports.",
      },
      {
        title: "Teacher review",
        body: "A teacher reviews each student's work against an answer key: what was missed, what was right, and what to do next.",
      },
    ],
    note: "The exercises use synthetic replays, not real attacks. Like the standard SENTINEL, this edition only organizes Wazuh alerts — it does not detect or block anything on its own.",
    cta: "Request a demo",
  },

  faq: {
    eyebrow: "FAQ",
    title: "Questions people often ask.",
    lead: "Something missing? Just write to us.",
    items: [
      {
        q: "How is SENTINEL different from Wazuh?",
        a: "Wazuh collects records and detects suspicious activity. SENTINEL reads the results and presents them so they are easy to understand, without replacing Wazuh and without detecting anything itself. It is not affiliated with Wazuh, Inc.",
      },
      {
        q: "Can SENTINEL block attacks automatically?",
        a: "No. Automated actions such as blocking an address are configured in Wazuh through its active response feature. That feature is not enabled in our lab at the moment, and it has not been validated for production.",
      },
      {
        q: "Does my data leave my server?",
        a: "There is no SENTINEL cloud; the application and your alert history stay on your server. Only public IP addresses are looked up with a GeoIP service, so they can be placed on the map.",
      },
      {
        q: "What do I need to use it?",
        a: "An Ubuntu server already running Wazuh (our lab runs Wazuh 4.14 in Docker) and the Wazuh agent on the devices you want to watch. The dashboard opens in a browser on the same network or over a VPN.",
      },
      {
        q: "Is SENTINEL available to everyone yet?",
        a: "Not as a finished product. SENTINEL is in early development and has only been validated in a laboratory. We share it through demonstrations, and the source code and installer are in the public repository.",
      },
      {
        q: "How do I request a demo?",
        a: `Email ${site.contactEmail} with your organization's name and what you would like to monitor. We will arrange a walkthrough, online or in person.`,
      },
    ],
  },

  contact: {
    eyebrow: "Contact",
    title: "Want to see it for yourself?",
    body: "We can show SENTINEL connected to a real Wazuh lab and talk through whether it fits your needs. Demos can be online or in person.",
    primary: "Request a demo",
    secondary: "Contact the team",
    emailPrefix: "Or write to",
  },

  footer: {
    description: "Security monitoring that is easy to understand, for Wazuh users.",
    statusLabel: "Status",
    status: "Early development, tested in a laboratory",
    columns: [
      {
        title: "SENTINEL",
        links: [
          { label: "Film", href: "#video" },
          { label: "How it works", href: "#how-it-works" },
          { label: "Features", href: "#features" },
          { label: "Who it's for", href: "#who-its-for" },
          { label: "For School", href: "#for-school" },
        ],
      },
      {
        title: "Documentation",
        links: [
          { label: "Introduction", href: "/en/docs" },
          { label: "Installation", href: "/en/docs/installation" },
          { label: "Troubleshooting", href: "/en/docs/troubleshooting" },
          { label: "Release status", href: "/en/docs/status" },
        ],
      },
      {
        title: "Help",
        links: [
          { label: "FAQ", href: "#faq" },
          { label: "Contact", href: "#contact" },
        ],
      },
    ],
    contactTitle: "Contact",
    attribution: "An independent student-led initiative from SMK Telkom Purwokerto.",
    attributionNote: "Not an official product of the school.",
    schoolLogoAlt: "SMK Telkom Purwokerto",
    legal:
      "Wazuh is a trademark of Wazuh, Inc. MITRE ATT&CK is a registered trademark of The MITRE Corporation. SENTINEL is not affiliated with either.",
  },

  mail: {
    demo: {
      subject: "SENTINEL demo request",
      body: "Hello SENTINEL team,\n\nWe would like to see a demonstration.\n\nOrganization:\nWhat we want to monitor:\nDo you already run Wazuh? (yes/no):\nPreferred time and format (online/in person):\n\nThank you.",
    },
    contact: {
      subject: "Question about SENTINEL",
      body: "Hello SENTINEL team,\n\n",
    },
  },
};
