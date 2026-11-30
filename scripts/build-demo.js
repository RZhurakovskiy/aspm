const { spawnSync } = require('node:child_process');

const result = spawnSync(process.execPath, [
  require.resolve('@vue/cli-service/bin/vue-cli-service.js'), 'build', '--mode', 'demo', '--dest', 'dist-demo',
], {
  env: { ...process.env, NODE_ENV: 'production' },
  stdio: 'inherit',
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
