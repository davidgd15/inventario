// Gera o InventarioTI.exe.
// A pasta do projeto fica no OneDrive, então a montagem é feita fora dele (em %USERPROFILE%\.inventario-ti-build)
// para o OneDrive não sincronizar os milhares de arquivos do node_modules. O .exe pronto volta para ./dist.
// Uso: node desktop/build.mjs
import { cpSync, mkdirSync, readFileSync, copyFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const projeto = join(dirname(fileURLToPath(import.meta.url)), "..");
const build = join(homedir(), ".inventario-ti-build");
const pkg = JSON.parse(readFileSync(join(projeto, "package.json"), "utf8"));

mkdirSync(join(build, "desktop"), { recursive: true });
for (const f of [...pkg.build.files, "desktop/icon.png"]) {
  const origem = join(projeto, f);
  if (existsSync(origem)) cpSync(origem, join(build, f));
}
const rodar = (cmd) => execSync(cmd, { cwd: build, stdio: "inherit" });
if (!existsSync(join(build, "node_modules", "electron-builder"))) rodar("npm install --no-audit --no-fund");
rodar("npx electron-builder --win portable");

mkdirSync(join(projeto, "dist"), { recursive: true });
try {
  copyFileSync(join(build, "dist", pkg.build.portable.artifactName), join(projeto, "dist", pkg.build.portable.artifactName));
} catch (e) {
  if (e.code !== "EBUSY" && e.code !== "EPERM") throw e;
  console.error(`\nO .exe novo está pronto, mas o antigo está aberto e não pôde ser substituído. Feche o programa e rode de novo: node desktop/build.mjs`);
  process.exit(1);
}
console.log("\nPronto: dist\\" + pkg.build.portable.artifactName);
