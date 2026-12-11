# Inventário TI como programa (.exe)

O `InventarioTI.exe` abre o mesmo site numa janela própria, sem depender do GitHub Pages.
Por dentro ele liga um servidor local em `http://127.0.0.1:5501`, que é um dos endereços liberados no login Microsoft (painel de Chamados) e no Firebase.

## Gerar ou atualizar o .exe

Depois de mudar qualquer arquivo do site, rode na pasta do projeto:

```
node desktop/build.mjs
```

O programa novo sai em `dist\InventarioTI.exe`. Na primeira vez o comando baixa o Electron (uns 150 MB) numa pasta fora do OneDrive (`%USERPROFILE%\.inventario-ti-build`); depois fica rápido.

Se o comando falhar com "Cannot create symbolic link" (winCodeSign), o Windows não deixou criar atalhos de arquivos do Mac que vêm no pacote. Extraia o pacote ignorando esses erros e rode de novo:

```
C="$LOCALAPPDATA/electron-builder/Cache/winCodeSign"; "$HOME/.inventario-ti-build/node_modules/7zip-bin/win/x64/7za.exe" x -y "$(ls $C/*.7z | head -1)" "-o$C/winCodeSign-2.6.0"
```
(no Git Bash; o aviso de erro no fim é esperado)

## Usar

- É um .exe portátil: não precisa instalar. Pode copiar para a área de trabalho ou para outro computador.
- O Windows pode mostrar "O Windows protegeu o computador" na primeira vez, porque o programa não tem assinatura digital. Clique em **Mais informações → Executar assim mesmo**.
- Não abra o app com o Live Server do VS Code ligado: os dois usam a porta 5501.
- Links do Teams e de e-mail abrem fora do app, no Teams e no Outlook.
- Menu **Exibir** (aperte Alt se estiver escondido): recarregar, zoom e ferramentas do desenvolvedor.

## Arquivos

- `desktop/main.js`: a janela e o servidor local (só serve os arquivos do site, nunca o `.env`).
- `desktop/build.mjs`: monta o .exe.
- `desktop/icon.png`: ícone do programa.
- `package.json`: versão e lista de arquivos que vão dentro do .exe. Se criar um arquivo novo no site, adicione aqui e em `ARQUIVOS` no `main.js`.
