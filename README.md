# ugcflix

Official JavaScript SDK, CLI, and stdio Model Context Protocol (MCP) server for [UGCFlix](https://ugcflix.com/) — the 9-engine AI UGC video ad studio.

- **Developer Docs**: https://ugcflix.com/developers
- **OpenAPI 3.1 Spec**: https://ugcflix.com/api/ugc/openapi.json
- **Studio**: https://ugcflix.com/
- **Pricing & Credit Table**: https://ugcflix.com/pricing
- **Support & Issues**: https://ugcflix.com/contact

## Requirements

- Node.js `>= 18`
- Zero external runtime dependencies

## Quickstart (CLI)

```bash
# Parse a Shopify, Amazon, or DTC product URL into structured Product DNA
npx ugcflix parse https://shop.example.com/products/vitamin-c-serum

# Draft a 15-second spoken-pace Hook-Body-CTA UGC script
npx ugcflix script --url https://shop.example.com/products/vitamin-c-serum --duration 15

# Generate a UGCFlix Studio deep link (add --open to launch in your browser)
npx ugcflix studio https://shop.example.com/products/vitamin-c-serum

# View the 9-engine credit pricing and limits table
npx ugcflix pricing
```

Or install globally:

```bash
npm install -g ugcflix
```

## Model Context Protocol (MCP) Server

Add UGCFlix to Claude Desktop, Cursor, Windsurf, or Codex:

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

- `parse_product_url`: Extracts product name, summary, OG/JSON-LD image URL, and UGC talking points from any public product URL.
- `draft_ugc_script`: Drafts a timed 5s–60s UGC script with spoken-pacing checks, lip-sync flags, and FTC/TikTok compliance notes.
- `build_studio_url`: Generates a pre-filled UGCFlix Studio URL (`https://ugcflix.com/?url=...#studio`).
- `get_pricing_specs`: Fetches the latest credit pricing and engine limits from `/pricing.md`.

## JavaScript SDK

```js
import {
  parseProductUrl,
  draftUgcScript,
  buildStudioUrl,
} from 'ugcflix';

const product = await parseProductUrl('https://shop.example.com/products/vitamin-c-serum');
const draft = await draftUgcScript({
  productName: product.productName,
  benefits: product.benefits,
  duration: 15,
  framework: 'Pain-Point',
});

console.log(draft.script);
console.log(buildStudioUrl(product.url));
```

## License

MIT — see [LICENSE](./LICENSE).
