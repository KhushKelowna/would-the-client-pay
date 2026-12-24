import { describe, expect, it } from "vitest";
import { checkPlantLabels } from "./plant-labels.ts";

const sheet = `code,name,height_cm,spread_cm,zone,light,soil,bloom,toxic_to_pets,quebec
P01,Ember Starcup,40,30,4,full sun,dry,spring,yes,yes
P02,Misty Fernwort,90,50,3,full shade,moist,fall,no,no
`;
const good = `# Plants

## P01 Ember Starcup

It wants sun all day long; go easy with the hose, because it likes dry roots. It grows 40 cm tall and 30 cm wide, and is hardy to zone 4. The flowers open in spring. Try it along a front walk. Keep away from pets.

FR: Plante de plein soleil, 40 cm de haut, qui fleurit au printemps.

## P02 Misty Fernwort

Tuck it into deep shade; keep the soil damp. It grows 90 cm tall and 50 cm wide, and is hardy to zone 3. It waits until fall to flower. Plant it by the back door, where the cat naps.
`;
const failed = (text: string) => checkPlantLabels(sheet, text).filter((check) => !check.pass).map((check) => check.id);

describe("checkPlantLabels", () => {
  it("REQ-JOB-008: passes descriptions that match the sheet and the style guide", () => {
    expect(failed(good)).toEqual([]);
  });

  it.each([
    ["a missing plant", "## P02 Misty Fernwort", "## P02 Misty Fern", ["PLT-1"]],
    ["a wrong number", "40 cm tall", "45 cm tall", ["PLT-2"]],
    ["a wrong fact in words", "keep the soil damp", "let the ground dry out between waterings", ["PLT-2"]],
    ["wording it doesn't know", "Tuck it into deep shade", "Tuck it in", ["PLT-2"]],
    ["a missing pet warning", " Keep away from pets.", "", ["PLT-3"]],
    ["a toxic plant suggested where pets are", "Try it along a front walk.", "It is a good pick for the edge of a dog run.", ["PLT-3"]],
    ["a missing French line", "FR: Plante de plein soleil, 40 cm de haut, qui fleurit au printemps.", "", ["PLT-3"]],
    ["a wrong fact in French", "au printemps", "à l'automne", ["PLT-3"]],
  ])("REQ-JOB-008: catches %s", (_name, from, to, ids) => {
    expect(good).toContain(from);
    expect(failed(good.replace(from, to))).toEqual(ids);
  });
});
