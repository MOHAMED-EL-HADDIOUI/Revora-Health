// One-off verification: i18n key parity (fr vs en; es = {...en, overrides})
// and cross-check of every t("...") call site against the catalogs.
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const src = readFileSync("client/src/lib/i18n.ts", "utf8");
const frStart = src.indexOf("  fr: {");
const enStart = src.indexOf("  en: {");
const frEnd = src.indexOf("  },", frStart);
const enEnd = src.indexOf("  },", enStart);

const extractKeys = block => {
  const set = new Set();
  for (const m of block.matchAll(/"([a-zA-Z0-9._-]+)"\s*:/g)) set.add(m[1]);
  return set;
};

const frKeys = extractKeys(src.slice(frStart, frEnd));
const enKeys = extractKeys(src.slice(enStart, enEnd));
console.log("fr keys:", frKeys.size, "| en keys:", enKeys.size, "(es = en + overrides)");

const missingInEn = [...frKeys].filter(k => !enKeys.has(k));
const missingInFr = [...enKeys].filter(k => !frKeys.has(k));
console.log("in fr but missing from en:", missingInEn.length ? missingInEn : "none");
console.log("in en but missing from fr:", missingInFr.length ? missingInFr : "none");

// t() call sites: t("a.b") and t("a.b", "fallback") — first quoted arg is the key
const grepOut = execSync('grep -rhoE "\\\\bt\\(\\"[a-zA-Z0-9._-]+" client/src --include=*.tsx --include=*.ts', { encoding: "utf8" });
const used = new Set();
for (const line of grepOut.trim().split("\n")) {
  const m = line.match(/^t\("([a-zA-Z0-9._-]+)/);
  if (m) used.add(m[1]);
}
console.log("distinct t() keys used:", used.size);
const unresolved = [...used].filter(k => !frKeys.has(k));
console.log("used but absent from catalogs:", unresolved.length ? unresolved : "none");
