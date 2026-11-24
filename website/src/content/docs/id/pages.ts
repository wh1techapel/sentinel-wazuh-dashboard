import type { ComponentType } from "react";

import type { DocSlug } from "../routes";
import Introduction from "./introduction";
import HowItWorks from "./how-it-works";
import Requirements from "./requirements";
import SetupScript from "./setup-script";
import Installation from "./installation";
import Configuration from "./configuration";
import FirstSignIn from "./first-sign-in";
import Interface from "./interface";
import Overview from "./overview";
import SecurityAlerts from "./security-alerts";
import Attackers from "./attackers";
import MitreAttack from "./mitre-attack";
import Agents from "./agents";
import Jagad from "./jagad";
import Reports from "./reports";
import Settings from "./settings";
import Troubleshooting from "./troubleshooting";
import Faq from "./faq";
import Api from "./api";
import Glossary from "./glossary";
import ReleaseStatus from "./status";

/** Isi halaman berbahasa Indonesia, satu per slug. */
export const pages: Record<DocSlug, ComponentType> = {
  "": Introduction,
  "how-it-works": HowItWorks,
  requirements: Requirements,
  "setup-script": SetupScript,
  installation: Installation,
  configuration: Configuration,
  "first-sign-in": FirstSignIn,
  interface: Interface,
  overview: Overview,
  "security-alerts": SecurityAlerts,
  attackers: Attackers,
  "mitre-attack": MitreAttack,
  agents: Agents,
  jagad: Jagad,
  reports: Reports,
  settings: Settings,
  troubleshooting: Troubleshooting,
  faq: Faq,
  api: Api,
  glossary: Glossary,
  status: ReleaseStatus,
};
