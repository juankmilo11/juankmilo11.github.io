// One-time Git integration setup. This never uploads a build or deploys a Worker.
// Supply credentials through the environment's secret settings, never arguments.
const account = process.env.CLOUDFLARE_ACCOUNT_ID || '47378767684d1d28be021cf5649e1952';
if (!/^[a-f\d]{32}$/.test(account)) throw new Error('Invalid Cloudflare account ID');
const projects = [
  { name: 'divina-esencia-juankmilo', command: 'npm run build:divina:cloudflare', output: 'dist/divina-cloudflare' },
  { name: 'jk-juankmilo', command: 'npm run validate:jk', output: 'dist/jk' },
  { name: 'vacata-juankmilo', command: 'npm run validate:vacata', output: 'dist/lbds' }
].map(app => ({
  name: app.name,
  production_branch: 'main',
  build_config: { build_command: app.command, destination_dir: app.output, root_dir: '' },
  deployment_configs: { production: { build_image_major_version: 3, env_vars: { NODE_VERSION: { type: 'plain_text', value: '24' } } } },
  source: { type: 'github', config: {
    owner: 'juankmilo11', owner_id: '74434983', repo_name: 'juankmilo11.github.io', repo_id: '1374979259',
    production_branch: 'main', production_deployments_enabled: true,
    preview_deployment_setting: 'none', pr_comments_enabled: false
  } }
}));
const args = process.argv.slice(2);
if (args.some(arg => arg !== '--apply') || args.length > 1) throw new Error('Use no arguments to review, or --apply to configure');
if (!args.includes('--apply')) {
  console.log(JSON.stringify({ account, action: 'Review only; no Cloudflare requests or changes', projects }, null, 2));
} else {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!token) throw new Error('Configure CLOUDFLARE_API_TOKEN securely in the Cloud environment with Account / Cloudflare Pages / Edit for this account');
  async function request(path, method = 'GET', body) {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects${path}`, {
      method, headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30000)
    });
    if (response.status === 404 && method === 'GET') return null;
    const result = await response.json();
    if (!response.ok || result.success !== true) {
      throw new Error(`Cloudflare ${method} failed (HTTP ${response.status}, codes: ${(result.errors || []).map(error => error.code).join(',')}). No automatic retry was made.`);
    }
    return result.result;
  }
  function verify(project, expected) {
    const config = project.source?.config;
    if (project.source?.type !== 'github' || config?.owner !== 'juankmilo11' || config?.repo_name !== 'juankmilo11.github.io' ||
      project.production_branch !== 'main' || config.production_branch !== 'main' || config.production_deployments_enabled === false || config.deployments_enabled === false ||
      project.build_config?.build_command !== expected.build_config.build_command || project.build_config?.destination_dir !== expected.build_config.destination_dir) {
      throw new Error(`Project ${expected.name} has a different configuration; inspect it before making further changes`);
    }
    return { name: project.name, subdomain: project.subdomain, source: 'github', production_branch: 'main', build: project.build_config };
  }
  // Confirm access to the existing account and integration before creating anything.
  const paca = await request('/paca-paula-daniela');
  if (paca?.source?.type !== 'github' || paca.source.config?.owner !== 'juankmilo11' || paca.source.config?.repo_name !== 'juankmilo11.github.io') {
    throw new Error('The existing PACA Git integration was not found in this account');
  }
  // Preflight both names so a conflicting existing project is never overwritten.
  const existing = [];
  for (const expected of projects) {
    const current = await request('/' + expected.name);
    if (current) verify(current, expected);
    existing.push(current);
  }
  for (let index = 0; index < projects.length; index++) {
    const expected = projects[index];
    if (!existing[index]) await request('', 'POST', expected);
    const confirmed = await request('/' + expected.name);
    console.log(JSON.stringify(verify(confirmed, expected)));
  }
  console.log('Git integrations configured. Wait for production deployments and verify CORS before reporting the apps as published.');
}
