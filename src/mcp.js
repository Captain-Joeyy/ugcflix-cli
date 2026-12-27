import {
  buildStudioUrl,
  draftUgcScript,
  getPricingSpecs,
  parseProductUrl,
} from './index.js';

const SERVER_INFO = {
  name: 'ugcflix',
  version: '0.1.0',
};

const PROTOCOL_VERSION = '2024-11-05';

export const MCP_TOOLS = [
  {
    name: 'parse_product_url',
    description:
      'Extract product title, description, OG/JSON-LD image URL, and UGC talking-point benefits from a public Shopify, Amazon, or DTC product URL via UGCFlix.',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'Public HTTP/HTTPS product page URL.',
        },
      },
      required: ['url'],
    },
  },
  {
    name: 'draft_ugc_script',
    description:
      'Draft a spoken-pace Hook-Body-CTA UGC video ad script (5s–60s) with pacing audit, lip-sync pronunciation flags, and FTC/TikTok compliance checks. Optionally pass a productUrl to parse automatically first.',
    inputSchema: {
      type: 'object',
      properties: {
        productUrl: {
          type: 'string',
          description: 'Optional public product URL to parse before drafting.',
        },
        productName: {
          type: 'string',
          description: 'Product name (required if productUrl is omitted).',
        },
        benefits: {
          type: 'array',
          items: { type: 'string' },
          description: 'Up to 12 concise product benefits or talking points.',
        },
        duration: {
          type: 'number',
          description: 'Target video duration in seconds (5 to 60, default 15).',
        },
        framework: {
          type: 'string',
          description:
            'Ad framework such as Pain-Point, Demo-First, Testimonial, or Problem-Solution.',
        },
        angle: {
          type: 'string',
          description: 'Optional creative brief or target audience angle.',
        },
      },
    },
  },
  {
    name: 'build_studio_url',
    description:
      'Build a direct UGCFlix Studio link that pre-fills a product URL for 2-credit Frame 1 preview and 9-engine MP4 video rendering.',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'Public HTTP/HTTPS product page URL.',
        },
      },
      required: ['url'],
    },
  },
  {
    name: 'get_pricing_specs',
    description:
      'Fetch the current UGCFlix 9-engine credit pricing table, free signup credit allowance, and platform limitations from https://ugcflix.com/pricing.md.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

export async function handleMcpRequest(msg, options = {}) {
  const { id, method, params } = msg ?? {};

  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    return null;
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    };
  }

  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: { tools: MCP_TOOLS },
    };
  }

  if (method === 'tools/call') {
    const toolName = params?.name;
    const args = params?.arguments ?? {};
    try {
      if (toolName === 'parse_product_url') {
        const data = await parseProductUrl(args.url, options);
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
          },
        };
      }

      if (toolName === 'draft_ugc_script') {
        let productName = args.productName;
        let benefits = Array.isArray(args.benefits) ? args.benefits : [];
        let parsed = null;
        if (args.productUrl) {
          parsed = await parseProductUrl(args.productUrl, options);
          if (!productName) productName = parsed.productName;
          if (!benefits.length && Array.isArray(parsed.benefits)) {
            benefits = parsed.benefits;
          }
        }
        const data = await draftUgcScript(
          {
            productName: productName || 'this product',
            benefits,
            duration: args.duration ?? 15,
            framework: args.framework,
            angle: args.angle,
          },
          options
        );
        const output = {
          ...(parsed ? { product: parsed } : {}),
          ...data,
          ...(args.productUrl
            ? { studioUrl: buildStudioUrl(args.productUrl, options) }
            : {}),
        };
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
          },
        };
      }

      if (toolName === 'build_studio_url') {
        const studioUrl = buildStudioUrl(args.url, options);
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: studioUrl }],
          },
        };
      }

      if (toolName === 'get_pricing_specs') {
        const markdown = await getPricingSpecs(options);
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: markdown }],
          },
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      };
    } catch (error) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [
            {
              type: 'text',
              text: error instanceof Error ? error.message : String(error),
            },
          ],
        },
      };
    }
  }

  if (id === undefined) return null;
  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

export function startMcpStdioServer(options = {}) {
  let buffer = Buffer.alloc(0);
  let framing = 'ndjson';

  const send = (payload) => {
    const json = JSON.stringify(payload);
    if (framing === 'content-length') {
      const len = Buffer.byteLength(json, 'utf8');
      process.stdout.write(`Content-Length: ${len}\r\n\r\n${json}`);
    } else {
      process.stdout.write(`${json}\n`);
    }
  };

  const dispatchMessage = async (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      send({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' },
      });
      return;
    }
    const response = await handleMcpRequest(msg, options);
    if (response) send(response);
  };

  const drain = () => {
    while (buffer.length > 0) {
      const preview = buffer.slice(0, 32).toString('utf8');
      if (/^Content-Length:/i.test(preview)) {
        framing = 'content-length';
        const headerEnd = buffer.indexOf('\r\n\r\n');
        if (headerEnd === -1) return;
        const headerStr = buffer.slice(0, headerEnd).toString('utf8');
        const match = /Content-Length:\s*(\d+)/i.exec(headerStr);
        if (!match) {
          buffer = buffer.slice(headerEnd + 4);
          continue;
        }
        const length = Number(match[1]);
        const bodyStart = headerEnd + 4;
        if (buffer.length < bodyStart + length) return;
        const body = buffer.slice(bodyStart, bodyStart + length).toString('utf8');
        buffer = buffer.slice(bodyStart + length);
        void dispatchMessage(body);
      } else {
        const nl = buffer.indexOf('\n');
        if (nl === -1) return;
        const line = buffer.slice(0, nl).toString('utf8').trim();
        buffer = buffer.slice(nl + 1);
        if (line) {
          framing = 'ndjson';
          void dispatchMessage(line);
        }
      }
    }
  };

  process.stdin.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    drain();
  });
  process.stdin.resume();
}
