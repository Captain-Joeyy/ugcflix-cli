#!/usr/bin/env node
import { execFile } from 'node:child_process';
import {
  buildStudioUrl,
  DEFAULT_BASE_URL,
  draftUgcScript,
  getPricingSpecs,
  parseProductUrl,
} from '../src/index.js';
import { startMcpStdioServer } from '../src/mcp.js';

const VERSION = '0.1.0';

function printHelp() {
  console.log(`ugcflix v${VERSION} — Official UGCFlix CLI & MCP Server

Usage:
  ugcflix parse <product-url> [--json]
  ugcflix script (--url <product-url> | --product <name>) [options]
  ugcflix studio <product-url> [--open]
  ugcflix pricing
  ugcflix mcp

Script options:
  --url <url>           Parse a public Shopify/Amazon/DTC product URL first
  --product <name>      Product name (when not using --url)
  --duration <sec>      Target clip duration in seconds (5–60, default: 15)
  --framework <name>    Framework (e.g. Pain-Point, Demo-First, Testimonial)
  --angle <text>        Optional creative brief or target audience angle
  --benefit <text>      Add a product benefit (repeatable)
  --base-url <url>      Override API origin (default: ${DEFAULT_BASE_URL})
  --json                Output raw JSON

Examples:
  ugcflix parse https://shop.example.com/products/vitamin-c-serum
  ugcflix script --url https://shop.example.com/products/vitamin-c-serum --duration 15
  ugcflix studio https://shop.example.com/products/vitamin-c-serum --open
  ugcflix mcp

Docs: https://ugcflix.com/developers
Support: https://ugcflix.com/contact`);
}

function parseFlags(argv) {
  const positionals = [];
  const flags = { benefit: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json' || arg === '--open' || arg === '--help' || arg === '-h' || arg === '--version' || arg === '-v') {
      flags[arg.replace(/^-+/, '')] = true;
      continue;
    }
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        flags[key] = true;
      } else {
        if (key === 'benefit') flags.benefit.push(next);
        else flags[key] = next;
        i++;
      }
      continue;
    }
    positionals.push(arg);
  }
  return { positionals, flags };
}

function openBrowser(url) {
  const cmd =
    process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
        ? 'cmd'
        : 'xdg-open';
  const args =
    process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  execFile(cmd, args, (err) => {
    if (err) {
      console.error(`Could not open browser automatically: ${err.message}`);
    }
  });
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === '-h' || command === '--help' || command === 'help') {
    printHelp();
    return;
  }
  if (command === '-v' || command === '--version' || command === 'version') {
    console.log(VERSION);
    return;
  }

  const { positionals, flags } = parseFlags(rest);
  if (flags.help || flags.h) {
    printHelp();
    return;
  }
  const options = flags['base-url'] ? { baseUrl: flags['base-url'] } : {};

  if (command === 'mcp') {
    startMcpStdioServer(options);
    return;
  }

  if (command === 'parse') {
    const url = positionals[0] || flags.url;
    if (!url) {
      console.error('Error: Provide a public product URL. Example: ugcflix parse https://example.com/product');
      process.exit(1);
    }
    const data = await parseProductUrl(url, options);
    if (flags.json) {
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    console.log(`Product: ${data.productName}`);
    if (data.description) console.log(`Summary: ${data.description}`);
    if (data.imageUrl) console.log(`Image:   ${data.imageUrl}`);
    if (Array.isArray(data.benefits) && data.benefits.length) {
      console.log('Benefits:');
      for (const b of data.benefits) console.log(`  - ${b}`);
    }
    console.log(`Studio:  ${buildStudioUrl(url, options)}`);
    return;
  }

  if (command === 'script') {
    const url = flags.url || (positionals[0]?.startsWith('http') ? positionals[0] : undefined);
    let productName = flags.product;
    let benefits = [...flags.benefit];
    let parsed = null;

    if (url) {
      parsed = await parseProductUrl(url, options);
      if (!productName) productName = parsed.productName;
      if (!benefits.length && Array.isArray(parsed.benefits)) {
        benefits = parsed.benefits;
      }
    }

    if (!productName) {
      console.error('Error: Provide --url <product-url> or --product "<name>".');
      process.exit(1);
    }

    const duration = Number(flags.duration ?? 15);
    const data = await draftUgcScript(
      {
        productName,
        benefits,
        duration,
        framework: flags.framework,
        angle: flags.angle,
      },
      options
    );

    if (flags.json) {
      console.log(
        JSON.stringify(
          {
            ...(parsed ? { product: parsed } : {}),
            ...data,
            ...(url ? { studioUrl: buildStudioUrl(url, options) } : {}),
          },
          null,
          2
        )
      );
      return;
    }

    const script = data.script || {};
    console.log(`Product:  ${productName} (${duration}s · ${data.source || 'ugcflix'})`);
    console.log(`\n[Hook]\n${script.hook || ''}`);
    console.log(`\n[Body]\n${script.body || ''}`);
    console.log(`\n[CTA]\n${script.cta || ''}`);
    if (Array.isArray(data.alternativeHooks) && data.alternativeHooks.length > 1) {
      console.log('\nAlternative hooks:');
      for (const alt of data.alternativeHooks.slice(1)) {
        console.log(`  - ${alt}`);
      }
    }
    const complianceItems = data.complianceFlags || data.compliance || [];
    if (Array.isArray(complianceItems) && complianceItems.length) {
      console.log('\nCompliance notes:');
      for (const item of complianceItems) {
        console.log(`  - [${item.code}] ${item.message}`);
      }
    }
    if (url) {
      console.log(`\nOpen in UGCFlix Studio:\n${buildStudioUrl(url, options)}`);
    }
    return;
  }

  if (command === 'studio') {
    const url = positionals[0] || flags.url;
    if (!url) {
      console.error('Error: Provide a product URL. Example: ugcflix studio https://example.com/product');
      process.exit(1);
    }
    const studioUrl = buildStudioUrl(url, options);
    console.log(studioUrl);
    if (flags.open) openBrowser(studioUrl);
    return;
  }

  if (command === 'pricing') {
    const text = await getPricingSpecs(options);
    console.log(text);
    return;
  }

  console.error(`Unknown command: ${command}\nRun "ugcflix --help" for usage.`);
  process.exit(1);
}

main().catch((err) => {
  console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
