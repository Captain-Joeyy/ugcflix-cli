# ugcflix

[![npm version](https://img.shields.io/npm/v/ugcflix)](https://www.npmjs.com/package/ugcflix)
[![license](https://img.shields.io/npm/l/ugcflix)](./LICENSE)

Official JavaScript SDK, CLI, and stdio Model Context Protocol (MCP) server for [UGCFlix](https://ugcflix.com/) — turn Shopify, Amazon, and DTC product URLs into paced AI UGC video ads across 9 video engines.

- **npm Package**: https://www.npmjs.com/package/ugcflix
- **GitHub Repository**: https://github.com/Captain-Joeyy/ugcflix-cli
- **Studio**: https://ugcflix.com/
- **Developer Docs**: https://ugcflix.com/developers
- **OpenAPI 3.1 Spec**: https://ugcflix.com/api/ugc/openapi.json
- **API Keys**: https://ugcflix.com/settings/apikeys
- **Pricing & Credit Table**: https://ugcflix.com/pricing
- **Support & Bug Reports**: https://ugcflix.com/contact

## UGCFlix Studio Tools

| Tool | What it does | Link |
| --- | --- | --- |
| **AI UGC Ad Generator** | Turn product URLs or photos into 9:16 TikTok & Meta creator ads with 0-credit script checks, 2-credit Frame 1 locks, and 16-credit opening-hook swaps | [ugcflix.com/tools/ai-ugc-ads-generator](https://ugcflix.com/tools/ai-ugc-ads-generator) |
| **AI Actor Generator** | Build custom AI actors from text or consented reference photos plus 52 licensed studio creators | [ugcflix.com/tools/ai-actors](https://ugcflix.com/tools/ai-actors) |
| **AI Product Video Generator** | Turn product photos into commercial studio video ads with Frame 1 visual lock and Kling 4.0 Reference Lock | [ugcflix.com/tools/ai-product-video-generator](https://ugcflix.com/tools/ai-product-video-generator) |
| **All AI Video Tools** | Browse every UGCFlix studio workflow and preset | [ugcflix.com/tools](https://ugcflix.com/tools) |

## Requirements

- Node.js `>= 18`
- Zero external runtime dependencies

## Quickstart (CLI)

```bash
# Parse a Shopify, Amazon, or DTC product URL into structured Product DNA (0 credits)
npx ugcflix parse https://shop.example.com/products/vitamin-c-serum

# Draft a 15-second spoken-pace Hook-Body-CTA UGC ad script with compliance checks (0 credits)
npx ugcflix script --url https://shop.example.com/products/vitamin-c-serum --duration 15

# Generate a pre-filled UGCFlix Studio link (add --open to launch in your browser)
npx ugcflix studio https://shop.example.com/products/vitamin-c-serum

# View the 9-engine credit pricing and limits table
npx ugcflix pricing
```

Or install globally:

```bash
npm install -g ugcflix
```

### Optional API Key Authentication

Public URL parsing and baseline script drafting require no API key. To authenticate live AI calls with your UGCFlix account, create an `sk_...` key at [https://ugcflix.com/settings/apikeys](https://ugcflix.com/settings/apikeys) and set:

```bash
export UGCFLIX_API_KEY="sk_your_api_key_here"
```

## Model Context Protocol (MCP) Server

Connect UGCFlix to Claude Desktop, Cursor, Windsurf, or Codex over stdio MCP:

```json
{
  "mcpServers": {
    "ugcflix": {
      "command": "npx",
      "args": ["-y", "ugcflix", "mcp"]
    }
  }
}
```

### Exposed MCP Tools

- `parse_product_url`: Extracts product title, description, OG/JSON-LD image URL, and UGC talking points from any public product URL.
- `draft_ugc_script`: Drafts a timed 5s–60s UGC script with spoken-pacing checks, lip-sync pronunciation flags, and FTC/TikTok compliance reminders.
- `build_studio_url`: Generates a pre-filled UGCFlix Studio URL (`https://ugcflix.com/?url=...#studio`).
- `get_pricing_specs`: Fetches the latest 9-engine credit table and limits from [https://ugcflix.com/pricing.md](https://ugcflix.com/pricing.md).

## JavaScript / TypeScript SDK

```js
import {
  parseProductUrl,
  draftUgcScript,
  buildStudioUrl,
} from 'ugcflix';

const dna = await parseProductUrl('https://shop.example.com/products/vitamin-c-serum');
const draft = await draftUgcScript({
  productName: dna.productName,
  benefits: dna.benefits,
  duration: 15,
  framework: 'Pain-Point',
});

console.log(draft.script);
console.log(buildStudioUrl(dna.url));
```

## REST API & OpenAPI 3.1

- OpenAPI 3.1 specification (ready for ChatGPT Custom GPT Actions): [https://ugcflix.com/api/ugc/openapi.json](https://ugcflix.com/api/ugc/openapi.json)
- Machine-readable capability overview: [https://ugcflix.com/llms.txt](https://ugcflix.com/llms.txt)
- Full developer documentation: [https://ugcflix.com/developers](https://ugcflix.com/developers)

## License

MIT — see [LICENSE](./LICENSE).
