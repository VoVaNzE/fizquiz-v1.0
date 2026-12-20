// Конфиг запуска для pm2:  pm2 start ecosystem.config.cjs
//
// NODE_EXTRA_CA_CERTS добавляет промежуточный сертификат GlobalSign
// (GCC R3 DV TLS CA 2020) в доверенные. Он нужен, потому что oge.fipi.ru
// отдаёт только листовой сертификат без цепочки, а Node этот промежуточный
// в комплекте не носит — без него fetch картинок падает с ошибкой TLS.

const path = require("path");

module.exports = {
  apps: [
    {
      name: "oge-server",
      script: "index.js",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_EXTRA_CA_CERTS: path.join(__dirname, "certs", "globalsign-gcc-r3-dv-2020.pem"),
      },
    },
  ],
};
