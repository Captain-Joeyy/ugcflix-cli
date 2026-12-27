import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildStudioUrl } from '../src/index.js';
import { handleMcpRequest, MCP_TOOLS } from '../src/mcp.js';

test('buildStudioUrl encodes product URL and targets #studio', () => {
  const url = buildStudioUrl('https://shop.example.com/products/glow-serum?ref=1');
  assert.equal(
    url,
    'https://ugcflix.com/?url=https%3A%2F%2Fshop.example.com%2Fproducts%2Fglow-serum%3Fref%3D1#studio'
  );
});

test('buildStudioUrl rejects non-HTTP schemes', () => {
  assert.throws(() => buildStudioUrl('javascript:alert(1)'), /http:\/\/ or https:\/\//);
});

test('MCP initialize and tools/list expose all 4 tools', async () => {
  const init = await handleMcpRequest({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2024-11-05' },
  });
  assert.equal(init.result.serverInfo.name, 'ugcflix');

  const list = await handleMcpRequest({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/list',
  });
  assert.equal(list.result.tools.length, MCP_TOOLS.length);

  const call = await handleMcpRequest({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: {
      name: 'build_studio_url',
      arguments: { url: 'https://shop.example.com/products/serum' },
    },
  });
  assert.match(call.result.content[0].text, /^https:\/\/ugcflix\.com\/\?url=/);
});
