import fs from "node:fs";
import path from "node:path";
import { UNIVERSITIES } from "../src/data/universities.js";

const API_KEY = process.env.DASHSCOPE_API_KEY;
const API_URL = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions";
const MODEL = "qwen-plus";
const OUT_PATH = path.resolve("src/data/zh_universities.json");

if (!API_KEY) {
  console.error("Missing DASHSCOPE_API_KEY");
  process.exit(1);
}

let existing = {};
if (fs.existsSync(OUT_PATH)) {
  try {
    existing = JSON.parse(fs.readFileSync(OUT_PATH, "utf8"));
  } catch {
    existing = {};
  }
}

const todo = UNIVERSITIES.filter((u) => !existing[u.id]);
console.log(`Total: ${UNIVERSITIES.length}, Already translated: ${Object.keys(existing).length}, Remaining: ${todo.length}`);

function toPayload(u) {
  return {
    id: u.id,
    name: u.name,
    country: u.country,
    delusion: {
      flair: u.delusion.flair,
      headline: u.delusion.headline,
      pitch: u.delusion.pitch,
    },
    reality: {
      flair: u.reality.flair,
      headline: u.reality.headline,
      roast: u.reality.roast,
    },
    honors: u.honors || null,
    comments: (u.comments || []).map((c) => ({
      id: c.id,
      flair: c.flair,
      body: c.body,
    })),
  };
}

async function translateBatch(batch) {
  const prompt = `你是頂尖的留學與學術圈毒舌諷刺寫手。請將以下大學陣列本土化改寫為「繁體中文」（台灣／港澳留學圈與論壇自然口吻：例如 灌水、水碩、學費鯨魚、偏科怪胎、大廠、量化、藤校、澳洲八大、ESG 漂綠、性價比等）。
要求：
1. 可以適度改寫讓梗更道地好笑，但保留原本的幽默、數據、獎項與排名事實。
2. 保留各欄位的 emoji（例如 🏅、⚖️、🤡、🖨️、🚨、🐐、👑、💸）。
3. 必須輸出嚴格合法的 JSON 物件，key 為每所學校的 id，value 結構完全一致：
{
  "<id>": {
    "name": "中文校名（可附英文簡稱）",
    "country": "中文國名",
    "delusion": { "flair": "...", "headline": "...", "pitch": "..." },
    "reality": { "flair": "...", "headline": "...", "roast": "..." },
    "honors": { "summary": "...", "awards": "...", "alumni": "...", "benchmark": "..." },
    "comments": [{ "id": "...", "flair": "...", "body": "..." }]
  }
}
不要輸出任何 markdown 標記或額外說明，只輸出純 JSON。

輸入資料：
${JSON.stringify(batch.map(toPayload))}`;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const activeModel = attempt === 1 ? MODEL : "qwen-plus";
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: activeModel,
          messages: [
            { role: "system", content: "You output only valid JSON. No markdown fences." },
            { role: "user", content: prompt },
          ],
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(75000),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`HTTP ${res.status}: ${errText}`);
      }
      const data = await res.json();
      let text = data.choices?.[0]?.message?.content?.trim() || "";
      text = text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "").trim();
      const parsed = JSON.parse(text);
      for (const u of batch) {
        if (!parsed[u.id]) throw new Error(`Missing id ${u.id} in response`);
      }
      return parsed;
    } catch (err) {
      console.error(`Batch ${batch.map((x) => x.id).join(",")} attempt ${attempt} failed:`, err.message);
      if (attempt === 3) return {};
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

const BATCH_SIZE = 3;
const CONCURRENCY = 8;
const batches = [];
for (let i = 0; i < todo.length; i += BATCH_SIZE) {
  batches.push(todo.slice(i, i + BATCH_SIZE));
}

let completed = 0;
async function worker() {
  while (batches.length > 0) {
    const batch = batches.shift();
    if (!batch) break;
    const translated = await translateBatch(batch);
    Object.assign(existing, translated);
    completed += batch.length;
    fs.writeFileSync(OUT_PATH, JSON.stringify(existing, null, 2), "utf8");
    console.log(`Progress: ${Object.keys(existing).length}/${UNIVERSITIES.length}`);
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
console.log("Done! Total translated:", Object.keys(existing).length);
