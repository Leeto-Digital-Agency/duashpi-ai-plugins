import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const errors = [];
const fail = message => errors.push(message);
const read = path => {
  try {
    return JSON.parse(readFileSync(join(root, path), 'utf8'));
  } catch (error) {
    fail(`${path}: ${error.message}`);
    return {};
  }
};
const within = (label, value, max) => {
  if (typeof value !== 'string' || value.length === 0 || value.length > max) {
    fail(`${label} must be 1–${max} characters (is ${typeof value === 'string' ? value.length : typeof value})`);
  }
};
const https = (label, value) => {
  if (typeof value !== 'string' || !/^https:\/\/[^\s@]+$/.test(value)) {
    fail(`${label} must be an https URL without credentials`);
  }
};

const openai = read('openai/plugin.json');
const openaiMcp = read('openai/mcp.json');
const claude = read('claude/.claude-plugin/plugin.json');
const claudeMcp = read('claude/.mcp.json');
const marketplace = read('.claude-plugin/marketplace.json');
const gemini = read('gemini-extension.json');

const listed = (marketplace.plugins ?? []).find(plugin => plugin.name === claude.name);
const versions = {
  'openai/plugin.json': openai.version,
  'claude/.claude-plugin/plugin.json': claude.version,
  '.claude-plugin/marketplace.json': listed?.version,
  'gemini-extension.json': gemini.version,
};
const version = openai.version;
if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) {
  fail('openai/plugin.json version must be a semantic version (x.y.z)');
}
for (const [file, value] of Object.entries(versions)) {
  if (value !== version) {
    fail(`${file} version ${value} differs from ${version}: bump every manifest together`);
  }
}

const servers = Object.values(openaiMcp.mcpServers ?? {});
if (servers.length !== 1) {
  fail('openai/mcp.json must declare exactly one MCP server');
}
const url = servers[0]?.url;
https('openai/mcp.json url', url);
if (servers[0]?.type !== 'streamable-http') {
  fail('openai/mcp.json server type must be streamable-http');
}
const allowed = ['type', 'url', 'headers'];
for (const key of Object.keys(servers[0] ?? {})) {
  if (!allowed.includes(key)) {
    fail(`openai/mcp.json server key ${key} is not allowed by the Agent Plugins schema`);
  }
}
if (servers[0]?.headers && Object.keys(servers[0].headers).length > 0) {
  fail('openai/mcp.json must not send headers (public submission rejects them)');
}
const urls = {
  'claude/.mcp.json': Object.values(claudeMcp.mcpServers ?? {})[0]?.url,
  'gemini-extension.json': Object.values(gemini.mcpServers ?? {})[0]?.httpUrl,
};
for (const [file, value] of Object.entries(urls)) {
  if (value !== url) {
    fail(`${file} points at ${value}, not ${url}`);
  }
}

if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(openai.name ?? '') || openai.name.length > 64) {
  fail('openai/plugin.json name must be lowercase letters, digits and single hyphens, at most 64 characters');
}
for (const name of [claude.name, gemini.name, listed?.name]) {
  if (name !== openai.name) {
    fail(`plugin name ${name} differs from ${openai.name}`);
  }
}
if ((openai.keywords ?? []).length > 25) {
  fail('openai/plugin.json may have at most 25 keywords');
}

const ui = openai.extensions?.['com.openai']?.interface ?? {};
within('interface.displayName', ui.displayName, 30);
within('interface.shortDescription', ui.shortDescription, 30);
within('interface.longDescription', ui.longDescription, 4000);
within('interface.developerName', ui.developerName, 80);
within('interface.category', ui.category, 80);
if (!Array.isArray(ui.capabilities) || ui.capabilities.length === 0 || ui.capabilities.length > 20) {
  fail('interface.capabilities must list 1–20 items');
}
(ui.capabilities ?? []).forEach((capability, i) => within(`interface.capabilities[${i}]`, capability, 120));
if ((ui.defaultPrompt ?? []).length > 3) {
  fail('interface.defaultPrompt may have at most 3 prompts');
}
(ui.defaultPrompt ?? []).forEach((prompt, i) => {
  within(`interface.defaultPrompt[${i}]`, prompt, 128);
  if (prompt.includes('@')) {
    fail(`interface.defaultPrompt[${i}] must not @mention anything`);
  }
});
for (const key of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) {
  https(`interface.${key}`, ui[key]);
}
for (const key of ['composerIcon', 'composerIconDark', 'logo', 'logoDark']) {
  if (ui[key] === undefined) {
    continue;
  }
  if (!ui[key].startsWith('./') || !existsSync(join(root, 'openai', ui[key]))) {
    fail(`interface.${key} ${ui[key]} must be a ./ path to a file in openai/`);
  }
}
if (!ui.composerIcon || !ui.logo) {
  fail('interface.composerIcon and interface.logo are required');
}

if (!listed) {
  fail(`.claude-plugin/marketplace.json does not list ${claude.name}`);
} else if (!existsSync(join(root, listed.source, '.claude-plugin/plugin.json'))) {
  fail(`.claude-plugin/marketplace.json source ${listed.source} has no .claude-plugin/plugin.json`);
}
if (gemini.contextFileName && !existsSync(join(root, gemini.contextFileName))) {
  fail(`gemini-extension.json contextFileName ${gemini.contextFileName} does not exist`);
}

if (process.argv.includes('--live') && errors.length === 0) {
  await checkServer(process.env.MCP_URL ?? url);
}

if (errors.length > 0) {
  console.error(errors.map(error => `✗ ${error}`).join('\n'));
  process.exit(1);
}
console.log(`✓ duashpi ${version} → ${url}`);

async function checkServer(endpoint) {
  let id = 0;
  const call = async (method, params = {}) => {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
      signal: AbortSignal.timeout(20000),
    });
    const text = await response.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      throw new Error(`${method}: HTTP ${response.status}, not JSON: ${text.slice(0, 120).replace(/\s+/g, " ")}`);
    }
    if (body.error) {
      throw new Error(`${method}: ${body.error.code} ${body.error.message}`);
    }
    return body.result;
  };

  try {
    const init = await call('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'duashpi-plugin-check', version },
    });
    console.log(`  server ${init.serverInfo?.name} ${init.serverInfo?.version}, protocol ${init.protocolVersion}`);
    const names = (await call('tools/list')).tools.map(tool => tool.name);
    for (const tool of ['search_listings', 'get_listing']) {
      if (!names.includes(tool)) {
        fail(`${endpoint} has no ${tool} tool (has ${names.join(', ')})`);
      }
    }
    const search = await call('tools/call', { name: 'search_listings', arguments: { limit: 1 } });
    if (search.isError || !Array.isArray(search.structuredContent?.items)) {
      fail(`${endpoint} search_listings did not return items`);
    } else {
      console.log(`  search_listings: ${search.structuredContent.total} listings`);
    }
  } catch (error) {
    fail(`${endpoint}: ${error.message}`);
  }
}
