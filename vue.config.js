const { defineConfig } = require("@vue/cli-service");
const path = require("node:path");
const demo = process.env.VUE_APP_DEMO_MODE === '1';
const mgc = process.env.VUE_APP_ANDON_MGC === '1';
const mgcRoot = process.env.ANDON_MGC_KIT_DIR;

if (mgc && (!demo || !mgcRoot)) {
  throw new Error('Для сборки MGC‑UI нужны режим demo и папка ANDON_MGC_KIT_DIR');
}

module.exports = defineConfig({
  publicPath: mgc ? '/demo/andon/' : '/',
  transpileDependencies: ["vuetify"],
  productionSourceMap: !demo,
  chainWebpack(config) {
    config.resolve.alias.set('@andon-ui', path.resolve(__dirname, 'src/mgc-demo', mgc ? 'install.js' : 'disabled.js'));
    if (mgc) config.resolve.alias.set('@andon-kit', path.resolve(mgcRoot));
    if (!demo || !config.plugins.has('copy')) return;
    config.plugin('copy').tap(([options]) => [{
      ...options,
      patterns: options.patterns.map((pattern) => ({
        ...pattern,
        globOptions: {
          ...pattern.globOptions,
          ignore: [...(pattern.globOptions?.ignore || []), '**/instruction/**'],
        },
      })),
    }]);
  },

  // devServer: {
  //   https: true
  // }
  devServer: {
    allowedHosts: [
      "test.sso.ag.ru", // Разрешить конкретный хост
      "localhost",
    ],
  },
});
