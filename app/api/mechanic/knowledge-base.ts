import { gateway, Output, streamText } from "ai";
import { z } from "zod";

export interface MechanicKnowledgeDoc {
  id: string;
  title: string;
  category:
    | "engine"
    | "maintenance"
    | "diagnostics"
    | "cooling"
    | "fuel"
    | "transmission"
    | "electrical"
    | "brakes";
  keywords: string[];
  content: string;
}

export interface MechanicSearchResult {
  docId: string;
  title: string;
  category: MechanicKnowledgeDoc["category"];
  snippet: string;
  confidence: number;
  content: string;
}

const mechanicKnowledge: MechanicKnowledgeDoc[] = [
  {
    id: "mk-001",
    title: "Brake Pad Replacement Best Practices",
    category: "brakes",
    keywords: [
      "brake pad",
      "caliper",
      "rotor",
      "torque",
      "ceramic",
      "semi metallic",
      "brake service",
    ],
    content:
      "Inspect rotor thickness and runout before pad replacement. Compress caliper piston slowly to avoid ABS hydraulic shock. Lubricate slide pins with high-temp silicone grease and apply anti-squeal compound to pad backing where appropriate. Common torque values: caliper guide pins 20-30 ft-lbs, bracket bolts 70-90 ft-lbs, but always use OEM service data. After installation, pump pedal until firm and perform a pad bedding procedure with progressive stops to transfer friction material evenly.",
  },
  {
    id: "mk-002",
    title: "Engine Oil Viscosity and Service Intervals",
    category: "maintenance",
    keywords: [
      "oil change",
      "5w-30",
      "0w-20",
      "synthetic",
      "service interval",
      "api sp",
      "dexos",
    ],
    content:
      "Use manufacturer-specified viscosity and certification (such as API SP, ACEA, or dexos). Turbocharged direct-injection engines often benefit from shorter intervals due to fuel dilution and higher thermal load. Typical intervals are 5,000-10,000 miles depending on duty cycle. Always replace the oil filter during service and verify fill quantity with dipstick or electronic level after engine warm-up and drain-back. Overfilling can aerate oil and reduce pressure under load.",
  },
  {
    id: "mk-003",
    title: "Timing Belt vs Timing Chain Service",
    category: "engine",
    keywords: [
      "timing belt",
      "timing chain",
      "interference engine",
      "camshaft",
      "crankshaft",
      "tensioner",
    ],
    content:
      "Timing belts are wear components with scheduled replacement intervals, often between 60,000 and 105,000 miles. Timing chains are lubricated by engine oil and usually last longer but can stretch if oil maintenance is poor. On interference engines, belt or chain failure can cause valve-to-piston contact. During belt service, replace tensioner and idlers, and often the water pump if belt-driven. After installation, rotate engine by hand two full revolutions and verify timing marks.",
  },
  {
    id: "mk-004",
    title: "OBD-II Misfire Diagnosis (P0300-P0308)",
    category: "diagnostics",
    keywords: [
      "misfire",
      "p0300",
      "spark plug",
      "coil",
      "injector",
      "compression test",
    ],
    content:
      "Start with freeze-frame data: load, RPM, fuel trims, and temperature. Check ignition components first: worn plugs, weak coils, and damaged boots are common causes. Then evaluate fuel delivery and injector balance. Use relative compression testing or a mechanical compression test to rule out valve and ring issues. Random misfire at idle with lean trims may indicate vacuum leaks; misfire under load may indicate ignition breakdown or fuel pressure drop.",
  },
  {
    id: "mk-005",
    title: "Cooling System Fundamentals",
    category: "cooling",
    keywords: [
      "coolant",
      "thermostat",
      "water pump",
      "radiator",
      "overheating",
      "bleed",
    ],
    content:
      "Use the correct coolant chemistry (OAT, HOAT, or hybrid formulas) and avoid mixing unknown types. Overheating diagnosis should include pressure test, fan operation check, thermostat verification, and flow confirmation. Air pockets can cause erratic temperature spikes, especially after coolant service; follow OEM bleed procedure. Low coolant with no external leak can indicate internal leakage such as head gasket failure.",
  },
  {
    id: "mk-006",
    title: "Turbocharged Engine Care",
    category: "engine",
    keywords: [
      "turbo",
      "boost",
      "intercooler",
      "oil coking",
      "pcv",
      "wastegate",
    ],
    content:
      "Turbo engines rely on clean oil for bearing lubrication and cooling. Delayed oil changes can lead to coking and restricted turbo oil passages. Check for boost leaks by pressure-testing charge pipes and intercooler joints. Wastegate and diverter valve faults can cause overboost or underboost codes. After hard driving, short cool-down operation helps reduce heat soak in older designs.",
  },
  {
    id: "mk-007",
    title: "Direct Injection Carbon Buildup",
    category: "engine",
    keywords: [
      "direct injection",
      "intake valve",
      "carbon",
      "walnut blast",
      "pcv",
      "catch can",
    ],
    content:
      "In many direct-injection engines, fuel no longer washes intake valves, allowing deposits to accumulate over time. Symptoms include rough idle, hesitation, and misfire under load. Inspection often requires borescope access through intake runners. Cleaning methods include chemical soak or walnut shell blasting. Frequent short trips and high oil vapor recirculation can accelerate buildup.",
  },
  {
    id: "mk-008",
    title: "Transmission Fluid Service Guidance",
    category: "transmission",
    keywords: [
      "transmission fluid",
      "atf",
      "cvt",
      "drain and fill",
      "flush",
      "slipping",
    ],
    content:
      "Use exact fluid specification for automatic, dual-clutch, or CVT systems. Many modern units are sensitive to friction modifier differences and fluid level errors. Prefer drain-and-fill intervals over aggressive power flushing on high-mileage units with unknown history. Set fluid level at specified fluid temperature using factory procedure. Delayed engagement, flare shifts, or shudder can indicate degraded fluid or internal wear.",
  },
  {
    id: "mk-009",
    title: "Battery and Charging System Checks",
    category: "electrical",
    keywords: [
      "battery",
      "alternator",
      "charging",
      "voltage drop",
      "cranking",
      "parasitic draw",
    ],
    content:
      "A healthy charging system typically shows 13.5-14.8V depending on load and strategy. Test battery state-of-health with conductance or load testing, not open-circuit voltage alone. Voltage drop testing under load identifies high resistance in cables and grounds. For no-start complaints with good battery and starter, inspect immobilizer behavior and starter command circuit.",
  },
  {
    id: "mk-010",
    title: "Fuel Trim Interpretation",
    category: "diagnostics",
    keywords: [
      "fuel trim",
      "stft",
      "ltft",
      "lean",
      "rich",
      "maf",
      "vacuum leak",
    ],
    content:
      "Short-term fuel trim (STFT) is rapid correction; long-term fuel trim (LTFT) is learned correction. High positive trims often indicate unmetered air, weak fuel delivery, or intake leaks. High negative trims can indicate excess fuel, leaking injectors, or MAF over-reporting. Evaluate trims across idle and cruise to separate vacuum-related issues from load-dependent fuel delivery faults.",
  },
  {
    id: "mk-011",
    title: "Spark Plug Selection and Gap",
    category: "maintenance",
    keywords: [
      "spark plug",
      "plug gap",
      "iridium",
      "platinum",
      "torque",
      "anti seize",
    ],
    content:
      "Use OEM heat range and electrode type. Incorrect heat range can cause fouling or pre-ignition risk. Verify gap to spec; turbo and high cylinder pressure applications may require tighter gaps. Torque plugs correctly into aluminum heads to avoid thread damage. Many modern plugs are nickel-coated and typically do not require anti-seize unless specified by manufacturer.",
  },
  {
    id: "mk-012",
    title: "PCV System and Oil Consumption",
    category: "engine",
    keywords: [
      "pcv",
      "oil consumption",
      "blow-by",
      "crankcase pressure",
      "blue smoke",
    ],
    content:
      "A restricted or failed PCV system can increase crankcase pressure, push oil through seals, and affect idle quality. Oil consumption diagnosis should distinguish external leaks, turbo seal leakage, valve stem seal wear, and ring sealing issues. Excessive crankcase vacuum can also indicate PCV regulation faults. Monitoring oil usage per 1,000 miles helps quantify severity.",
  },
  {
    id: "mk-013",
    title: "Engine Compression and Leakdown Testing",
    category: "diagnostics",
    keywords: [
      "compression",
      "leakdown",
      "rings",
      "valves",
      "head gasket",
      "cylinder",
    ],
    content:
      "Compression tests compare cylinder pressure output while cranking; leakdown tests locate where pressure escapes. Low compression with air heard in intake suggests intake valve leakage; in exhaust suggests exhaust valve leakage; in crankcase suggests ring wear. Adjacent cylinders low can indicate a head gasket breach between cylinders. Always disable fuel and ignition during testing.",
  },
  {
    id: "mk-014",
    title: "Cooling Fan Control and Overheat in Traffic",
    category: "cooling",
    keywords: [
      "cooling fan",
      "overheat at idle",
      "relay",
      "fan module",
      "ac pressure",
    ],
    content:
      "Overheat at low speed but normal highway temperature often points to airflow issues. Check fan command from ECU, relay/module operation, and fan motor current draw. Verify condenser and radiator fins are not blocked. On some systems, A/C pressure can request fan speed changes; A/C faults may impact cooling fan behavior.",
  },
  {
    id: "mk-015",
    title: "Engine Knock and Octane Basics",
    category: "engine",
    keywords: [
      "knock",
      "detonation",
      "octane",
      "pre-ignition",
      "timing retard",
      "knock sensor",
    ],
    content:
      "Octane rating reflects resistance to knock, not energy content. Engines calibrated for premium can lose power and efficiency on lower octane as timing is retarded to prevent knock. Persistent knock events under correct fuel may indicate excessive intake temperatures, carbon hotspots, EGR faults, or sensor issues. Severe pre-ignition can damage pistons quickly.",
  },
  {
    id: "mk-016",
    title: "Diesel Engine Glow Plug and DPF Notes",
    category: "engine",
    keywords: ["diesel", "glow plug", "dpf", "regen", "soot", "egr"],
    content:
      "Hard cold starts on diesel engines can involve weak glow plugs, module faults, or low cranking speed. DPF systems require periodic regeneration to burn soot. Frequent short trips can interrupt regen and raise soot load, eventually triggering limp mode. Use low-ash oil specification required by the engine to protect aftertreatment components.",
  },
];

function lexicalSearch(query: string): MechanicSearchResult[] {
  const q = query.toLowerCase();
  const queryTerms = q.split(/\s+/).filter((term) => term.length > 2);

  return mechanicKnowledge
    .map((doc) => {
      const titleLower = doc.title.toLowerCase();
      const contentLower = doc.content.toLowerCase();
      let score = 0;

      if (titleLower.includes(q)) score += 0.45;

      for (const term of queryTerms) {
        if (doc.keywords.some((keyword) => keyword.includes(term)))
          score += 0.2;
        if (titleLower.includes(term)) score += 0.1;
        if (contentLower.includes(term)) score += 0.06;
      }

      const confidence = Math.min(1, score);

      let snippet = doc.content.slice(0, 180) + "...";
      for (const term of queryTerms) {
        const idx = contentLower.indexOf(term);
        if (idx !== -1) {
          const start = Math.max(0, idx - 45);
          const end = Math.min(doc.content.length, idx + 145);
          snippet =
            (start > 0 ? "..." : "") +
            doc.content.slice(start, end) +
            (end < doc.content.length ? "..." : "");
          break;
        }
      }

      return {
        docId: doc.id,
        title: doc.title,
        category: doc.category,
        snippet,
        confidence,
        content: doc.content,
      };
    })
    .filter((result) => result.confidence > 0)
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 8);
}

const semanticRerankSchema = z.object({
  evaluations: z.array(
    z.object({
      docId: z.string(),
      relevance: z.number().min(0).max(1),
      technicalDepth: z.number().min(0).max(1),
      reasoning: z.string(),
    }),
  ),
});

export async function searchMechanicKnowledge(
  query: string,
): Promise<MechanicSearchResult[]> {
  const lexicalCandidates = lexicalSearch(query);

  if (lexicalCandidates.length === 0) {
    return [];
  }

  try {
    const rerankResult = streamText({
      model: gateway("openai/gpt-4o-mini"),
      output: Output.object({ schema: semanticRerankSchema }),
      prompt: `You are reranking mechanic knowledge-base snippets for a customer question.

Question:
${query}

Candidates:
${lexicalCandidates
  .map(
    (candidate, index) =>
      `${index + 1}. docId=${candidate.docId}\nTitle: ${candidate.title}\nCategory: ${candidate.category}\nSnippet: ${candidate.snippet}`,
  )
  .join("\n\n")}

Rate each candidate from 0 to 1 for:
- relevance: semantic fit for the user's problem
- technicalDepth: how actionable and technically useful the content appears

Return one evaluation for each docId provided.`,
    });

    const object = await rerankResult.output;

    const semanticMap = new Map(
      object.evaluations.map((evaluation) => {
        const semanticScore =
          evaluation.relevance * 0.7 + evaluation.technicalDepth * 0.3;
        return [evaluation.docId, semanticScore] as const;
      }),
    );

    return lexicalCandidates
      .map((candidate) => {
        const semanticScore = semanticMap.get(candidate.docId) ?? 0;
        return {
          ...candidate,
          confidence: Math.min(
            1,
            candidate.confidence * 0.58 + semanticScore * 0.42,
          ),
        };
      })
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 5);
  } catch {
    // If semantic reranking fails, keep lexical retrieval available.
    return lexicalCandidates.slice(0, 5);
  }
}

export function listKnowledgeTopics(): string[] {
  return mechanicKnowledge.map((doc) => doc.title);
}
