// Versão desktop (.exe) do Inventário TI.
// Abre o mesmo site dentro de uma janela própria, servido por um servidor local em http://127.0.0.1:5501.
// O endereço fixo é necessário porque o login Microsoft (painel de Chamados) só volta para endereços
// cadastrados no registro do app no Entra ID, e o Firebase aceita "127.0.0.1"/"localhost" por padrão.
const { app, BrowserWindow, shell, dialog, Menu } = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");

// O Electron põe o nome do programa ("InventárioTI/1.0.0") na identificação do navegador (User-Agent) e
// manda o "á" como um byte que não é UTF-8 válido. O Supabase responde 500 "Something went wrong" a
// qualquer pedido assim. Por isso a identificação fica só com letras sem acento.
app.userAgentFallback = app.userAgentFallback
  .normalize("NFD")
  .replace(/[̀-ͯ]/g, "")
  .replace(/[^\x20-\x7E]/g, "");

const PORTA = 5501;
const ORIGEM = `http://127.0.0.1:${PORTA}`;
const RAIZ = path.join(__dirname, "..");

// Só estes arquivos do site são servidos (nunca .env ou outros arquivos da pasta).
const ARQUIVOS = new Set([
  "index.html", "auth-redirect.html", "style.css", "favicon.svg",
  "app.js", "planta.js", "chamados.js", "chamados-dataverse.js",
  "runtime-config.js", "firebase-assets.js", "supabase-assets.js",
]);
const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
};

function iniciarServidor() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      let nome = decodeURIComponent(new URL(req.url, ORIGEM).pathname).replace(/^\/+/, "") || "index.html";
      if (!ARQUIVOS.has(nome)) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end("Não encontrado");
      }
      fs.readFile(path.join(RAIZ, nome), (err, dados) => {
        if (err) {
          res.writeHead(500);
          return res.end();
        }
        res.writeHead(200, { "Content-Type": TIPOS[path.extname(nome)] || "application/octet-stream", "Cache-Control": "no-cache" });
        res.end(dados);
      });
    });
    srv.once("error", reject);
    srv.listen(PORTA, "127.0.0.1", () => resolve(srv));
  });
}

// Links que devem abrir fora do app (Teams, e-mail, sites comuns).
const abrirFora = (url) => /^mailto:/i.test(url) || /^https:\/\/teams\.microsoft\.com\/l\//i.test(url) || /^msteams:/i.test(url);
const ehLoginMicrosoft = (url) => /^https:\/\/(login\.microsoftonline\.com|login\.microsoft\.com|login\.live\.com)\//i.test(url);

function criarJanela() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: "Inventário TI",
    autoHideMenuBar: true,
    backgroundColor: "#f4f6fb",
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    // about:blank: o painel abre a janela antes e depois manda para o Teams; o login Microsoft usa popup.
    if (url === "about:blank" || url.startsWith(ORIGEM) || ehLoginMicrosoft(url)) {
      return { action: "allow", overrideBrowserWindowOptions: { width: 520, height: 680, autoHideMenuBar: true } };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("did-create-window", (filho) => {
    const desviar = (e, url) => {
      if (abrirFora(url)) {
        e.preventDefault();
        shell.openExternal(url);
        filho.close();
      }
    };
    filho.webContents.on("will-navigate", desviar);
    filho.webContents.on("will-redirect", desviar);
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith(ORIGEM)) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });

  win.loadURL(ORIGEM + "/index.html");
  return win;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let janela = null;
  app.on("second-instance", () => {
    if (janela) {
      if (janela.isMinimized()) janela.restore();
      janela.focus();
    }
  });
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: "Exibir", submenu: [{ role: "reload", label: "Recarregar" }, { role: "forceReload", label: "Recarregar tudo" }, { type: "separator" }, { role: "zoomIn", label: "Aumentar" }, { role: "zoomOut", label: "Diminuir" }, { role: "resetZoom", label: "Tamanho normal" }, { type: "separator" }, { role: "toggleDevTools", label: "Ferramentas do desenvolvedor" }] },
    ]));
    try {
      await iniciarServidor();
    } catch (e) {
      dialog.showErrorBox(
        "Inventário TI",
        e.code === "EADDRINUSE"
          ? `A porta ${PORTA} já está em uso (provavelmente o Live Server do VS Code ou outra janela do app). Feche-o e abra o app de novo.`
          : "Não foi possível iniciar o app: " + e.message,
      );
      return app.quit();
    }
    janela = criarJanela();
  });
  app.on("window-all-closed", () => app.quit());
}
