const { pathToFileURL } = require("node:url");
process.argv[2] = pathToFileURL(
  require("node:path").resolve("dist/index.html"),
).href;
require("./layout.cjs");
