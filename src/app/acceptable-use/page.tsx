import type { Metadata } from "next";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { LegalPage, type LegalSection } from "@/components/site/legal";

export const metadata: Metadata = { title: "Acceptable use and safety", description: "NEXORA content rules, consent requirements, prohibited uses and reporting." };

const sections: LegalSection[] = [
  { heading: "1. Adults only", paragraphs: ["NEXORA is intended only for adults aged 18 or older. Users must truthfully confirm their age before accessing the service. A self-declaration is not an identity check; NEXORA may apply additional age-assurance measures where required."] },
  { heading: "2. Consent and real people", paragraphs: ["Do not create, upload, edit or distribute sexual or intimate imagery of a real person without that person's explicit, informed consent. Do not use NEXORA to sexualize, impersonate, harass, threaten or defame a real person. Do not use reference images to alter a real person's clothing or produce intimate imagery."] },
  { heading: "3. Prohibited content", paragraphs: ["Any sexual content involving minors or people represented as minors is prohibited, including fictional, synthetic, edited or age-ambiguous depictions. Also prohibited are non-consensual intimate imagery, sexual exploitation, coercion, trafficking, threats, targeted harassment, fraud, unlawful impersonation and content that infringes another person's rights."] },
  { heading: "4. Upload rights", paragraphs: ["Only upload images, video and other material that you own or are authorized to use. You are responsible for obtaining permission from identifiable people and for complying with the terms of the model provider used for a generation."] },
  { heading: "5. Moderation and enforcement", paragraphs: ["Prompts, uploaded references and generated outputs may be screened using automated and human review to enforce these rules and respond to reports. NEXORA may block a generation, remove content, restrict features or suspend or terminate accounts for violations or attempts to evade safeguards."] },
  { heading: "6. Reporting", paragraphs: ["Report suspected non-consensual imagery, exploitation, impersonation or other policy violations through the support channel supplied with your account. Include the relevant job ID or content location where possible. Do not redistribute the reported material."] },
  { heading: "7. Provider disclosures", paragraphs: ["NEXORA routes generation requests to configured third-party model providers. Prompts and reference assets needed to complete a job may be transmitted to those providers. Provider availability, model behavior and provider-specific content rules may vary."] },
];

export default function AcceptableUsePage() {
  return <><Navbar /><LegalPage title="Acceptable use & safety" updated="November 29, 2026" intro="NEXORA requires adult access, respect for consent and responsible use of generated media. These rules apply to prompts, uploads, outputs and sharing." sections={sections} /><Footer /></>;
}
