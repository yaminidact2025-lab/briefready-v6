export type PrivacyMode = "offline" | "hosted";
export type Provider = "google" | "openai";

export const PROVIDER_LABEL: Record<Provider, string> = { google: "Google Gemini", openai: "OpenAI" };

export const PRIVACY_COPY: Record<PrivacyMode, { label: string; note: string }> = {
  offline: { label: "Offline · zero retention", note: "Runs entirely in your browser. Nothing is sent or stored after the session." },
  hosted: { label: "Hosted AI", note: "Your message is sent to the provider you choose when you run an audit. Drafts are kept locally in IndexedDB." },
};

export function ndaWarning(nda: boolean, mode: PrivacyMode): string | null {
  return nda && mode === "hosted"
    ? "This message is marked NDA-covered. Offline mode is recommended, because hosted mode sends the text to a provider."
    : null;
}

export const hostedConsent = (p: Provider) => `Your message will be sent to ${PROVIDER_LABEL[p]} for analysis. Continue?`;
