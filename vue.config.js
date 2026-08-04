const { defineConfig } = require("@vue/cli-service");
module.exports = defineConfig({
  transpileDependencies: ["vuetify"],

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
