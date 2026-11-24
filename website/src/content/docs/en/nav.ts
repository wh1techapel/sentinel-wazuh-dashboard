import type { DocGroup } from "../nav";

/**
 * English titles and one-sentence descriptions of the documentation, grouped as in the sidebar.
 * Same slugs, in the same order, as id/nav.ts and docSlugs in ../routes.ts (the search-index
 * script checks this). Page bodies live next to this file, one module per slug.
 */
export const docGroups: DocGroup[] = [
  {
    title: "Getting started",
    pages: [
      {
        slug: "",
        title: "Introduction",
        description:
          "What SENTINEL is, what it does with your Wazuh alerts, and what it leaves to Wazuh.",
      },
      {
        slug: "how-it-works",
        title: "How SENTINEL works",
        description:
          "The path an alert takes from the Wazuh manager to the dashboard, and the rules applied on the way.",
      },
      {
        slug: "requirements",
        title: "Requirements",
        description: "Host, software, network, and browser requirements for running SENTINEL.",
      },
      {
        slug: "setup-script",
        title: "Install with setup.sh",
        description:
          "The installer that inspects the host, reuses what works, installs what is missing, and stops on conflicts.",
      },
    ],
  },
  {
    title: "Installation and setup",
    pages: [
      {
        slug: "installation",
        title: "Installation",
        description:
          "The deployment methods that exist today, what each one installs, and how to verify it.",
      },
      {
        slug: "configuration",
        title: "Configuration reference",
        description:
          "Environment variables, location overrides, sign-in rules, and network access settings.",
      },
      {
        slug: "first-sign-in",
        title: "First sign-in",
        description: "Open the dashboard, sign in, and switch from sample data to your Wazuh alerts.",
      },
    ],
  },
  {
    title: "Using the dashboard",
    pages: [
      {
        slug: "interface",
        title: "Navigating the dashboard",
        description:
          "The sidebar, the top bar, the data source switcher, shareable links, and keyboard shortcuts.",
      },
      {
        slug: "overview",
        title: "Overview",
        description: "Severity totals, the threat map, and the summary panels on the start page.",
      },
      {
        slug: "security-alerts",
        title: "Security alerts",
        description: "Search, filter, sort, and open individual alerts with their full log line.",
      },
      {
        slug: "attackers",
        title: "Threat investigation",
        description:
          "The Penyerang page: alerts grouped by source IP and country, with a per-source history.",
      },
      {
        slug: "mitre-attack",
        title: "MITRE ATT&CK",
        description:
          "How SENTINEL displays the ATT&CK tactics and techniques that Wazuh rules attach to alerts.",
      },
      {
        slug: "agents",
        title: "Agents",
        description: "Alert activity per Wazuh agent, and what the page can and cannot tell you.",
      },
      {
        slug: "jagad",
        title: "JAGAD assistant",
        description:
          "The built-in, rule-based analysis panel: topics, risk score, and its limitations.",
      },
      {
        slug: "reports",
        title: "Reports",
        description: "Generate a printable summary for a period, export alerts to CSV, or save as PDF.",
      },
      {
        slug: "settings",
        title: "Settings",
        description: "Per-browser preferences for refresh, time range, alert limit, and time zone.",
      },
    ],
  },
  {
    title: "Operations and reference",
    pages: [
      {
        slug: "troubleshooting",
        title: "Troubleshooting",
        description:
          "Symptoms, causes, diagnostic steps, and fixes for the problems seen in practice.",
      },
      {
        slug: "faq",
        title: "FAQ",
        description: "Specific questions about data, accuracy, privacy, and scope.",
      },
      {
        slug: "api",
        title: "API reference",
        description: "The HTTP endpoints the dashboard uses, with request and response formats.",
      },
      {
        slug: "glossary",
        title: "Interface labels",
        description: "English meanings of the Indonesian labels used in the dashboard.",
      },
      {
        slug: "status",
        title: "Release status",
        description: "What is available, what is lab-tested only, and what is planned.",
      },
    ],
  },
];
