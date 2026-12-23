/**
 * JSON-LD expansion of real sheets under the served context: the case-study
 * product and organization sheets, and the live-state fixture, expanded by a
 * JSON-LD 1.1 processor that resolves `@context` from the context document's
 * URL (served here from the repository file, which the site serves verbatim).
 * Every property inside a pagefront object that the vocabulary mints must
 * expand to an IRI under https://themachineweb.org/pagefront/vocabulary/, and
 * a Schema.org-native member inside the same object must still expand under
 * Schema.org. The loader fetches nothing: the Schema.org context is a stub
 * declaring its default vocabulary, which is the trap the context document
 * exists to avoid.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import jsonld from "jsonld";

const here = dirname(fileURLToPath(import.meta.url));
const commerce = join(here, "..", "..");
const read = (...parts) => JSON.parse(readFileSync(join(commerce, ...parts), "utf8"));

const PF = "https://themachineweb.org/pagefront/vocabulary/";
const SCHEMA = "http://schema.org/";
const CONTEXT_URL = "https://themachineweb.org/pagefront/vocabulary/context.jsonld";
const CONTEXT_DOCUMENT = read("spec", "context.jsonld");
const SOURCE = read("spec", "context-terms.json");

const documentLoader = async (url) => {
  if (url === CONTEXT_URL) return { contextUrl: null, document: CONTEXT_DOCUMENT, documentUrl: url };
  if (url === "https://schema.org" || url === "https://schema.org/") {
    return { contextUrl: null, document: { "@context": { "@vocab": SCHEMA } }, documentUrl: url };
  }
  throw new Error(`the test fetches no remote document: ${url}`);
};

const expand = async (data) => (await jsonld.expand(data, { documentLoader }))[0];

/** Every expanded node whose @type names a pagefront type, with that type's bare name. */
function pagefrontNodes(node, out = []) {
  if (Array.isArray(node)) {
    for (const item of node) pagefrontNodes(item, out);
    return out;
  }
  if (typeof node !== "object" || node === null) return out;
  const types = Array.isArray(node["@type"]) ? node["@type"] : [];
  for (const t of types) if (typeof t === "string" && t.startsWith(PF)) out.push({ type: t.slice(PF.length), node });
  for (const [key, value] of Object.entries(node)) {
    if (key === "@type") continue;
    // A JSON literal's value is data, never a node.
    if (key === "@value") continue;
    pagefrontNodes(value, out);
  }
  return out;
}

/** The sheets under test: each must reference the context document in @context. */
const SHEETS = [
  ["case-studies/kimai/jackie-pear.en-GB.json", ["Gemstone", "Material", "MadeToOrderTerms", "Duration", "Configurator", "ConfiguratorPricing", "RelatedProduct", "SizeRecommendation"]],
  ["case-studies/nitto/pull-col-roule-youri-orange.fr.json", ["ManufacturingStage", "Material", "SizeChart", "Measurement", "ModelReference", "LegalEntity", "Construction", "Suitability"]],
  ["case-studies/blackbird/blackbird-v3.en.json", ["FeatureGroup", "RelatedProduct", "ManufacturingStage", "Suitability"]],
  ["case-studies/kimai/kimai.en-GB.json", ["SocialAccount"]],
  ["case-studies/nitto/nitto-knitwear.fr.json", ["SocialAccount", "AuthorizedResellers", "PricingCondition"]],
  ["lint/test/fixtures/org-e-005/clean.json", ["LiveState"]],
  ["lint/test/fixtures/pdp-e-025/clean.json", ["DeliveryEstimate"]],
];

for (const [path, expectedTypes] of SHEETS) {
  test(`${path}: every pagefront-minted member inside a pagefront object expands into the Pagefront namespace`, async () => {
    const sheet = read(...path.split("/"));
    // The recommended form: the inline prefix beside the context document.
    assert.ok(Array.isArray(sheet.data["@context"]) && sheet.data["@context"].includes(CONTEXT_URL), "the sheet references the context document");
    const expanded = await expand(sheet.data);
    const nodes = pagefrontNodes(expanded);
    const seen = new Set(nodes.map((n) => n.type));
    for (const t of expectedTypes) assert.ok(seen.has(t), `${path} carries a ${t}`);
    for (const { type, node } of nodes) {
      const members = SOURCE.types[type]?.members ?? {};
      for (const member of Object.keys(members)) {
        assert.equal(node[`${SCHEMA}${member}`], undefined, `${type}.${member} expanded under Schema.org`);
      }
      for (const key of Object.keys(node)) {
        if (key.startsWith(SCHEMA)) {
          const bare = key.slice(SCHEMA.length);
          assert.ok(!(bare in members), `${type}.${bare} is a pagefront member and expanded under Schema.org`);
        }
      }
    }
  });
}

test("the named members land in the Pagefront namespace: colorGrade, purity, productionLeadTime, availabilityFeed, pricingFeed", async () => {
  const kimai = await expand(read("case-studies", "kimai", "jackie-pear.en-GB.json").data);
  const gemstone = kimai[`${PF}gemstone`][0];
  assert.ok(`${PF}colorGrade` in gemstone, "colorGrade");
  assert.deepEqual(gemstone["@type"], [`${PF}Gemstone`]);
  const material = kimai[`${PF}materialComposition`][0]["@list"][0];
  assert.ok(`${PF}purity` in material, "purity");
  assert.ok(`${SCHEMA}material` in material, "material stays Schema.org's");
  const mto = kimai[`${PF}madeToOrderTerms`][0];
  const leadTime = mto[`${PF}productionLeadTime`];
  assert.ok(leadTime, "productionLeadTime");
  assert.ok(`${PF}minDays` in leadTime[0], "minDays inside the nested Duration");
  const liveState = (await expand(read("lint", "test", "fixtures", "org-e-005", "clean.json").data))[`${PF}liveState`][0];
  assert.deepEqual(liveState["@type"], [`${PF}LiveState`]);
  for (const feed of ["availabilityFeed", "pricingFeed"]) {
    assert.deepEqual(liveState[`${PF}${feed}`], [{ "@id": "https://merchant.example/pagefront/commerce/live-state.json" }], feed);
  }
});

test("a configuration and a measurement row are JSON literals, so their free keys are not read as terms", async () => {
  const kimai = await expand(read("case-studies", "kimai", "jackie-pear.en-GB.json").data);
  const pricing = kimai[`${SCHEMA}offers`][0][`${PF}configuratorPricing`][0];
  assert.equal(pricing[`${PF}baseConfiguration`][0]["@type"], "@json");
  assert.equal(pricing[`${PF}modifiers`][0]["@type"], "@json");
  const nitto = await expand(read("case-studies", "nitto", "pull-col-roule-youri-orange.fr.json").data);
  const measurement = nitto[`${PF}sizeChart`][0][`${PF}measurements`][0]["@list"][0];
  assert.equal(measurement[`${PF}values`][0]["@type"], "@json");
});

test("the scoping does not over-reach: name inside a gemstone object expands to schema:name", async () => {
  const sheet = read("case-studies", "kimai", "jackie-pear.en-GB.json");
  sheet.data["pagefront:gemstone"].name = "Pear-cut lab-grown diamond";
  const gemstone = (await expand(sheet.data))[`${PF}gemstone`][0];
  assert.deepEqual(gemstone[`${SCHEMA}name`], [{ "@value": "Pear-cut lab-grown diamond" }]);
  assert.equal(gemstone[`${PF}name`], undefined);
});

test("the type-scoped context also applies where a pagefront object is reached through a Schema.org property", async () => {
  // A Gemstone placed under Schema.org's `material` on a Product: the property
  // carries no scoped context, so the @type's own does the work.
  const data = {
    "@context": ["https://schema.org", CONTEXT_URL],
    "@type": "Product",
    material: { "@type": "pagefront:Gemstone", type: "sapphire", colorGrade: "royal blue", name: "Ceylon sapphire" },
  };
  const gemstone = (await expand(data))[`${SCHEMA}material`][0];
  assert.deepEqual(gemstone["@type"], [`${PF}Gemstone`]);
  assert.ok(`${PF}colorGrade` in gemstone);
  assert.ok(`${PF}type` in gemstone);
  assert.ok(`${SCHEMA}name` in gemstone);
});

test("under the inline prefix alone the same members expand under Schema.org, which is what PDP-W-048 and ORG-W-011 warn about", async () => {
  const sheet = read("case-studies", "kimai", "jackie-pear.en-GB.json");
  sheet.data["@context"] = ["https://schema.org", { pagefront: PF }];
  const gemstone = (await expand(sheet.data))[`${PF}gemstone`][0];
  assert.ok(`${SCHEMA}colorGrade` in gemstone);
  assert.equal(gemstone[`${PF}colorGrade`], undefined);
});

test("suitability: the level values expand to IRIs of the vocabulary, the prose stays text, audienceType stays Schema.org's", async () => {
  const sheet = read("lint", "test", "fixtures", "pdp-e-027", "clean.json");
  const node = (await expand(sheet.data))[`${PF}suitability`][0];
  assert.deepEqual(node["@type"], [`${PF}Suitability`]);
  assert.deepEqual(node[`${PF}experienceLevel`], [{ "@id": `${PF}beginner` }, { "@id": `${PF}intermediate` }]);
  assert.deepEqual(node[`${PF}engagementLevel`], [{ "@id": `${PF}casual` }, { "@id": `${PF}enthusiast` }]);
  assert.deepEqual(node[`${PF}intendedUse`], [{ "@value": "Trail running" }]);
  assert.deepEqual(node[`${PF}benefit`], [{ "@value": "Neutral support" }]);
  assert.deepEqual(node[`${SCHEMA}audienceType`], [{ "@value": "trail runners" }]);
});

test("the enumerations of the context source are the schema head's", () => {
  const { properties } = read("spec", "product.json").$defs.suitability;
  const { members } = SOURCE.types.Suitability;
  for (const field of ["experienceLevel", "engagementLevel"]) {
    assert.deepEqual(members[field].enumeration.values, properties[field].items.enum);
  }
});
