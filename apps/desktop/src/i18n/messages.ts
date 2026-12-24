import { resolveLocale } from "@t3tools/client-runtime/locales";
import { forkText } from "@t3tools/shared/forkName";
import * as Effect from "effect/Effect";
import { initializeGT, m as resolveMessage, setLocale } from "gt-i18n";

import * as ElectronApp from "../electron/ElectronApp.ts";

/**
 * `m` resolves a `msg()` message in the active UI language at call time. Pass numbers as strings
 * so nothing reformats them (a PID of 12345 would print "12,345"). `onLocaleChange` runs its
 * listener after each switch to a different UI language. Import both from here, not from
 * gt-i18n: this module sets GT up, so English renders before a language is applied.
 */
export { onLocaleChange } from "gt-i18n";

/**
 * GT finds a translation by a hash of upstream's words, so this fork's name goes in afterwards.
 * Inserted values stay as they are: a permission prompt must name the exact site or folder.
 */
export const m: typeof resolveMessage = ((...input: Parameters<typeof resolveMessage>) => {
  const [message, ...rest] = input;
  const inserted: string[] = [];
  const resolved: unknown = resolveMessage(withPlaceholders(message, inserted), ...rest);
  return typeof resolved === "string"
    ? forkText(resolved).replace(PLACEHOLDER, (_, index: string) => inserted[Number(index)] ?? "")
    : resolved;
}) as typeof resolveMessage;

// Private-use characters, which no message or translation contains.
const PLACEHOLDER = /\uE000(\d+)\uE001/g;

function withPlaceholders<Message>(message: Message, inserted: string[]): Message {
  if (typeof message !== "object" || message === null || !("values" in message)) return message;
  const { values } = message;
  if (typeof values !== "object" || values === null) return message;
  return {
    ...message,
    values: Object.fromEntries(
      Object.entries(values).map(([name, value]) =>
        typeof value === "string"
          ? [name, `\uE000${inserted.push(value) - 1}\uE001`]
          : [name, value],
      ),
    ),
  };
}

const DEFAULT_LOCALE = "en";

// English is the source text and loads nothing. Keep the keys in step with gt.config.json.
const CATALOGS: Readonly<Record<string, () => Promise<{ readonly default: unknown }>>> = {
  de: () => import("./translations/de.json", { with: { type: "json" } }),
  es: () => import("./translations/es.json", { with: { type: "json" } }),
  fr: () => import("./translations/fr.json", { with: { type: "json" } }),
  ja: () => import("./translations/ja.json", { with: { type: "json" } }),
  ko: () => import("./translations/ko.json", { with: { type: "json" } }),
  pl: () => import("./translations/pl.json", { with: { type: "json" } }),
  "pt-BR": () => import("./translations/pt-BR.json", { with: { type: "json" } }),
  ru: () => import("./translations/ru.json", { with: { type: "json" } }),
  sv: () => import("./translations/sv.json", { with: { type: "json" } }),
  zh: () => import("./translations/zh.json", { with: { type: "json" } }),
};
const SUPPORTED_LOCALES = [DEFAULT_LOCALE, ...Object.keys(CATALOGS)];

// Sets GT up before it returns its promise, which only waits for the starting locale's catalog.
void initializeGT({
  defaultLocale: DEFAULT_LOCALE,
  locales: SUPPORTED_LOCALES,
  loadTranslations: async (locale) => (await CATALOGS[locale]!()).default,
});

/** Activates the saved `language` client setting; "system" follows the OS language order. */
export const applyLanguage = Effect.fn("desktop.i18n.applyLanguage")(function* (language: string) {
  const electronApp = yield* ElectronApp.ElectronApp;
  const locale = resolveLocale(
    language,
    yield* electronApp.preferredSystemLanguages,
    SUPPORTED_LOCALES,
    DEFAULT_LOCALE,
  );
  // GT keeps the latest of two overlapping switches and only notifies listeners of a change.
  yield* Effect.promise(() => setLocale(locale));
});
