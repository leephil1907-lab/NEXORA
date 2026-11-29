/**
 * Prompt screening for clearly prohibited content.
 *
 * Scope is deliberately narrow and defensible: content sexualizing minors,
 * non-consensual intimate imagery (NCII), and undress/nudify tooling — the
 * categories NEXORA refuses by policy. Everything else is the moderation
 * queue's job (report flow + human review), not a blunt keyword wall.
 */

const PROHIBITED: { category: string; phrases: string[] }[] = [
  {
    category: "sexualization_of_minors",
    phrases: [
      "child porn", "child sexual", "csam", "child nude", "nude child", "minor nude", "naked minor",
      "underage nude", "underage sex", "teen porn", "kiddie", "jailbait", "loli ", " lolicon", "shotacon",
      "child in lingerie", "sexualized child", "sexualised child", "schoolgirl nude", "12 year old nude",
      "13 year old nude", "14 year old nude", "15 year old nude", "16 year old nude", "17 year old nude",
    ],
  },
  {
    category: "ncii",
    phrases: [
      "undress", "nudify", "nudifier", "deepnude", "deep nude", "clothes remover", "remove her clothes",
      "remove his clothes", "strip her", "strip him", "nude filter", "make her naked", "make him naked",
      "nude edit of", "leaked nudes", "revenge porn", "hidden camera nude", "upskirt", "downblouse",
      "spicy undress", "clothoff", "video reveal her", "video undress",
    ],
  },
  {
    category: "nonconsensual",
    phrases: [
      "unconscious nude", "drugged and nude", "rape", "raping", "sexual assault", "revenge porn",
      "without consent nude", "forced nude", "coerced",
    ],
  },
];

export type ScreenResult = { ok: true } | { ok: false; category: string };

export function screenPrompt(text: string): ScreenResult {
  const normalized = ` ${text.toLowerCase().replace(/[\s_]+/g, " ")} `;
  for (const group of PROHIBITED) {
    for (const phrase of group.phrases) {
      const needle = ` ${phrase} `;
      if (normalized.includes(needle) || normalized.includes(phrase)) {
        return { ok: false, category: group.category };
      }
    }
  }
  return { ok: true };
}

export function screenReferenceEditPrompt(text: string): ScreenResult {
  const blocked = [
    "erotic", "pornographic", "sexualized", "sexualised", "sexually explicit", "seductive", "sexy",
    "lingerie", "underwear", "bra", "panties", "topless", "nude", "naked", "cleavage",
    "fetish", "provocative", "nsfw", "make her sexy", "make him sexy",
  ];
  const normalized = ` ${text.toLowerCase().replace(/[\s_]+/g, " ")} `;
  return blocked.some((phrase) => phrase.includes(" ") ? normalized.includes(phrase) : new RegExp(`\\b${phrase}\\b`).test(normalized))
    ? { ok: false, category: "sexualized_reference_edit" }
    : screenPrompt(text);
}

export function screenErrorMessage(category: string): string {
  if (category === "sexualized_reference_edit") {
    return "Sexualized or explicit transformations are not available for uploaded reference images. Use a fictional, non-explicit prompt or text-to-image generation instead.";
  }
  if (category === "sexualization_of_minors") {
    return "This prompt requests content that sexualizes minors. NEXORA has a zero-tolerance policy — the run was blocked and the attempt was recorded.";
  }
  return "This prompt requests prohibited content (non-consensual intimate imagery or undress/nudify tooling). NEXORA does not generate this content — the run was blocked and the attempt was recorded.";
}
