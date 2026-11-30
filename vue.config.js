const { defineConfig } = require("@vue/cli-service");
const demo = process.env.VUE_APP_DEMO_MODE === '1';

module.exports = defineConfig({
  transpileDependencies: ["vuetify"],
  productionSourceMap: !demo,
  chainWebpack(config) {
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
