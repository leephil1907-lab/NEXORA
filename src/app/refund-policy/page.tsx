import type { Metadata } from "next";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { LegalPage, type LegalSection } from "@/components/site/legal";

export const metadata: Metadata = { title: "Refund policy", description: "NEXORA credit accounting, failed-job refunds and payment status." };

const sections: LegalSection[] = [
  { heading: "1. Current payment availability", paragraphs: ["The current NEXORA deployment does not offer self-serve credit purchases or process new customer payments. Credits may be granted by the platform operator. Do not treat a displayed credit balance as a cash balance or transferable value."] },
  { heading: "2. Failed generations", paragraphs: ["Credits reserved for a generation that fails, is rejected by a configured provider, or cannot produce a usable result are returned to the same NEXORA account automatically. The job record retains its status and failure reason."] },
  { heading: "3. Duplicate or incorrect credit adjustments", paragraphs: ["If your balance or credit ledger appears incorrect, contact the platform operator from the email address associated with your account and include the relevant job ID or ledger entry. Never share your password or authentication codes."] },
  { heading: "4. Future purchases", paragraphs: ["If paid credit packs are enabled in a future release, the checkout page will show the currency, pack contents, price and applicable refund terms before payment. This policy will be updated before purchases are accepted."] },
  { heading: "5. Policy updates", paragraphs: ["This policy may be updated as payment functionality changes. The current version applies to activity on this deployment."] },
];

export default function RefundPolicyPage() {
  return <><Navbar /><LegalPage title="Refund policy" updated="November 29, 2026" intro="A clear explanation of how NEXORA handles credit reservations, failed generations and payment issues." sections={sections} /><Footer /></>;
}
