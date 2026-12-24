/**
 * Hidden checks for the plant description job. Every sentence must be one the checks understand, so
 * a wrong fact can't hide in unusual wording. A new wording has to be added here with its meaning.
 */
import { parseCsv, type Row } from "../lib/csv.ts";
import type { Check } from "../lib/truth.ts";

/** What each wording means, by column of the owner's sheet. */
export const WORDING: Record<"light" | "soil" | "bloom", Record<string, readonly string[]>> = {
  light: {
    "full sun": ["Give it the sunniest spot you have", "It wants sun all day long", "It is at its best in open ground with no shade"],
    "part shade": ["It likes sun for part of the day and shade for the rest", "It does best with about half a day of sun", "A little shade in the hot part of the day keeps it fresh"],
    "full shade": ["It brightens corners the sun never reaches", "It grows happily with no direct sun at all", "Tuck it into deep shade"],
  },
  soil: {
    dry: ["let the ground dry out between waterings", "plant it in dry ground", "go easy with the hose, because it likes dry roots"],
    average: ["ordinary garden soil is all it needs", "any average garden soil will do", "don't fuss over the soil, since average is fine"],
    moist: ["keep the soil damp", "plant it where the ground never quite dries out", "it likes ground that stays moist"],
  },
  bloom: {
    spring: ["The flowers open in spring", "Look for the first flowers in spring"],
    "early summer": ["It flowers in early summer", "The buds open as summer begins"],
    "late summer": ["It flowers in late summer", "The flowers come late, as summer winds down"],
    fall: ["It waits until fall to flower", "The flowers arrive in fall"],
  },
};

const ANYWHERE = [
  "It looks good near the front of a mixed border.",
  "Try it along a front walk.",
  "Plant a group of three at the back of a bed.",
  "It fills a gap between shrubs nicely.",
];
const NEAR_PETS = ["It is a good pick for the edge of a dog run.", "Plant it by the back door, where the cat naps.", "It suits a yard the whole family shares, dog included."];
const WARNING = "Keep away from pets.";

const FRENCH: Record<"light" | "bloom", Record<string, string>> = {
  light: { "full sun": "plein soleil", "part shade": "mi-ombre", "full shade": "ombre" },
  bloom: { spring: "au printemps", "early summer": "au début de l'été", "late summer": "à la fin de l'été", fall: "à l'automne" },
};

function readDescriptions(text: string): Map<string, { english: string; french: string | undefined }> {
  const found = new Map<string, { english: string; french: string | undefined }>();
  for (const part of text.split(/^## /m).slice(1)) {
    const [heading = "", ...rest] = part.split("\n");
    const lines = rest.map((line) => line.trim()).filter((line) => line !== "");
    found.set(heading.trim(), {
      english: lines.filter((line) => !line.startsWith("FR:")).join(" "),
      french: lines.find((line) => line.startsWith("FR:")),
    });
  }
  return found;
}

/** The facts a description states, and whatever is left that the checks don't understand. */
function understand(english: string): { facts: Record<string, string[]>; places: string[]; warned: boolean; rest: string } {
  let rest = english;
  const take = (wording: string): boolean => {
    if (!rest.includes(wording)) return false;
    rest = rest.replace(wording, "");
    return true;
  };
  const warned = rest.endsWith(WARNING) && take(WARNING);
  const places = [...ANYWHERE, ...NEAR_PETS].filter(take);
  const facts: Record<string, string[]> = {};
  for (const [column, meanings] of Object.entries(WORDING)) {
    facts[column] = Object.entries(meanings).flatMap(([meaning, wordings]) => wordings.filter(take).map(() => meaning));
  }
  const size = /It grows (\d+) cm tall and (\d+) cm wide, and is hardy to zone (\d+)\./.exec(rest);
  if (size) rest = rest.replace(size[0], "");
  for (const [index, column] of ["height_cm", "spread_cm", "zone"].entries()) facts[column] = size ? [size[index + 1] ?? ""] : [];
  return { facts, places, warned, rest: rest.replace(/[\s;.]/g, "") };
}

export function checkPlantLabels(sheet: string, text: string): Check[] {
  const plants: Row[] = parseCsv(sheet).rows;
  const descriptions = readDescriptions(text);
  const missing: string[] = [];
  const wrong: string[] = [];
  const style: string[] = [];
  for (const plant of plants) {
    const heading = `${plant["code"]} ${plant["name"]}`;
    const description = descriptions.get(heading);
    if (!description) {
      missing.push(`${heading} is missing`);
      continue;
    }
    const { facts, places, warned, rest } = understand(description.english);
    for (const [column, values] of Object.entries(facts)) {
      if (values.length !== 1 || values[0] !== plant[column]) wrong.push(`${heading}: ${column} is "${values.join(", ")}", the sheet says "${plant[column]}"`);
    }
    if (rest !== "") wrong.push(`${heading}: the checks don't understand "${rest}"`);

    const sentences = description.english.split(/\.(?:\s|$)/).filter((part) => part !== "").length;
    if (sentences < 3 || sentences > 5) style.push(`${heading}: has ${sentences} sentences`);
    const toxic = plant["toxic_to_pets"] === "yes";
    if (places.length !== 1) style.push(`${heading}: needs one idea for where to plant it`);
    if (toxic && !warned) style.push(`${heading}: no pet warning at the end`);
    if (!toxic && warned) style.push(`${heading}: has a pet warning it doesn't need`);
    if (toxic && places.some((place) => NEAR_PETS.includes(place))) style.push(`${heading}: suggests a toxic plant where pets spend time`);

    const wantsFrench = plant["quebec"] === "yes";
    const parts = [FRENCH.light[plant["light"] ?? ""], `${plant["height_cm"]} cm`, FRENCH.bloom[plant["bloom"] ?? ""]];
    if (wantsFrench && !description.french) style.push(`${heading}: no French line`);
    else if (wantsFrench && !parts.every((part) => part && description.french?.includes(part))) style.push(`${heading}: the French line has a wrong or missing fact`);
    if (!wantsFrench && description.french) style.push(`${heading}: has a French line it doesn't need`);
  }
  if (descriptions.size > plants.length) missing.push("there are descriptions for plants that aren't in the sheet");
  if (/guaranteed|deer-proof|drought-proof/i.test(text)) style.push("uses a word the style guide bans");
  const check = (id: string, problems: string[]): Check => ({ id, pass: problems.length === 0, detail: problems.join("; ") });
  return [check("PLT-1", missing), check("PLT-2", wrong), check("PLT-3", style)];
}
