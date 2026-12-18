// Uses the library packages straight from ../../packages (no publish, no copy), while making
// sure React and React Native always come from this app, so there is only one copy of each.
const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const appRoot = __dirname;
const packagesRoot = path.resolve(appRoot, "../../packages");

const config = getDefaultConfig(appRoot);
config.watchFolders = [packagesRoot];
config.resolver.nodeModulesPaths = [path.resolve(appRoot, "node_modules")];
// packages/native/node_modules has its own react link (a dev dependency for typechecking).
// Without this, Metro would find that one first and the app would run two copies of React.
config.resolver.disableHierarchicalLookup = true;
config.resolver.extraNodeModules = {
  "@mihawksolutions/core": path.join(packagesRoot, "core"),
  "@mihawksolutions/native": path.join(packagesRoot, "native"),
};

// Read the packages' source ("mihawk-source" export condition), not their published dist/.
config.resolver.unstable_enablePackageExports = true;
config.resolver.unstable_conditionNames = [
  "mihawk-source",
  ...(config.resolver.unstable_conditionNames ?? ["require", "import"]),
];

module.exports = config;
