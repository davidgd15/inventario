# Chamados TI: implantação

Ambiente: CSC Prod (`orga10912f2.crm2.dynamics.com`), site do CSC (`d68cd15c-…`).
Página: `chamados-ti.html` (colar no portal, igual às outras).

## 1. Tabela `SolicitacoesChamado`

| Item | Valor |
|---|---|
| Nome de exibição | Solicitação de Chamado (plural: SolicitacoesChamado) |
| Nome lógico | `crf9e_solicitacaochamado` |
| Entity set (Web API) | `crf9e_solicitacaochamados` |
| Coluna principal | `crf9e_titulo` (Assunto, texto 200) |
| Propriedade | Usuário ou equipe (para dar dono ao atendente de TI) |

### Colunas

| Coluna | Nome lógico | Tipo | Obs. |
|---|---|---|---|
| Número | `crf9e_numerochamado` | Numeração automática | formato `CH-{SEQNUM:5}` |
| Assunto | `crf9e_titulo` | Texto (200) | principal, obrigatório |
| Solicitante | `crf9e_solicitante` | Pesquisa → Contato | nav. `crf9e_Solicitante` |
| Empresa | `crf9e_empresa` | Pesquisa → `cr4a4_empresa` | nav. `crf9e_Empresa`, opcional |
| Tipo | `crf9e_tipo` | Escolha | ver abaixo |
| Tema | `crf9e_categoria` | Escolha | ver abaixo |
| Descrição | `crf9e_descricao` | Várias linhas (4000) | |
| Quando aconteceu | `crf9e_dataocorrencia` | Data e hora | |
| Frequência | `crf9e_frequencia` | Escolha | |
| Quem é afetado | `crf9e_impacto` | Escolha | |
| Urgência | `crf9e_prioridade` | Escolha | |
| Sistema/equipamento | `crf9e_sistemaafetado` | Texto (200) | |
| Telefone/ramal | `crf9e_telefone` | Texto (20) | |
| Atendimento preferido | `crf9e_atendimento` | Escolha | |
| Local | `crf9e_local` | Texto (100) | |
| Quer conversar | `crf9e_querconversar` | Sim/Não | |
| Data da conversa | `crf9e_dataconversa` | Data e hora | horário sugerido pelo usuário |
| Formato da conversa | `crf9e_formatoconversa` | Escolha | |
| Anexo | `crf9e_anexo` | Arquivo (10 MB) | |
| Status | `crf9e_status` | Escolha | padrão Aberto |
| Origem | `crf9e_origem` | Escolha | Portal / Teams |
| Responsável na TI | `crf9e_responsavel` | Texto (100) | preenchido pela TI |
| Resposta da TI | `crf9e_respostati` | Várias linhas (4000) | o usuário vê na página |
| Resolvido em | `crf9e_dataresolucao` | Data e hora | |
| Avaliação | `crf9e_avaliacao` | Número inteiro (1–5) | usuário avalia quando Resolvido |
| Comentário da avaliação | `crf9e_comentarioavaliacao` | Várias linhas (1000) | |
| Observação interna | `crf9e_observacaointerna` | Várias linhas | **só TI, não vai para a Web API** |

### Valores das escolhas (a página usa exatamente estes)

- **Tipo:** 223870000 Problema / erro · 223870001 Reclamação · 223870002 Melhoria / sugestão · 223870003 Precisa de ajuste · 223870004 Dúvida · 223870005 Acesso / senha · 223870006 Equipamento / programa · 223870007 Marcar conversa
- **Tema:** 223870000 Computador / notebook · …01 Internet / rede / Wi-Fi · …02 E-mail / Outlook · …03 Teams · …04 Impressora · …05 Celular / telefonia · …06 Portal CSC / sistemas internos · …07 Power BI / relatórios · …08 Acessos e senhas · …09 SharePoint / OneDrive · …10 Outro
- **Urgência:** 223870000 Baixa · …01 Média · …02 Alta · …03 Urgente
- **Quem é afetado:** 223870000 Só eu · …01 Minha equipe · …02 A empresa toda
- **Frequência:** 223870000 Aconteceu uma vez · …01 Às vezes · …02 Sempre
- **Atendimento:** 223870000 Remoto · …01 Presencial · …02 Tanto faz
- **Formato da conversa:** 223870000 Reunião no Teams · …01 Presencial · …02 Ligação
- **Status:** 223870000 Aberto · …01 Em análise · …02 Em atendimento · …03 Aguardando você · …04 Conversa agendada · …05 Resolvido · …06 Cancelado
- **Origem:** 223870000 Portal · …01 Teams

## 2. Portal

1. **Site settings**
   - `Webapi/crf9e_solicitacaochamado/enabled` = `true`
   - `Webapi/crf9e_solicitacaochamado/fields` = `crf9e_solicitacaochamadoid,crf9e_numerochamado,crf9e_titulo,crf9e_solicitante,crf9e_empresa,crf9e_tipo,crf9e_categoria,crf9e_descricao,crf9e_dataocorrencia,crf9e_frequencia,crf9e_impacto,crf9e_prioridade,crf9e_sistemaafetado,crf9e_telefone,crf9e_atendimento,crf9e_local,crf9e_querconversar,crf9e_dataconversa,crf9e_formatoconversa,crf9e_anexo,crf9e_anexo_name,crf9e_status,crf9e_origem,crf9e_responsavel,crf9e_respostati,crf9e_dataresolucao,crf9e_avaliacao,crf9e_comentarioavaliacao,createdon,modifiedon`
2. **Permissão de tabela** "Chamados TI – meus chamados": escopo **Contato**, relação `crf9e_solicitante`, Ler + Criar + Alterar (sem Excluir), anexar/anexar a; papel **Utilizadores Autenticados** (não dar a Anónimos). A página pega a Empresa: a permissão que já existe para `cr4a4_empresa` atende.
   - Diferente das outras tabelas do CSC (escopo Global), aqui cada um só vê os próprios chamados também pela Web API.
3. **Página** `/chamados-ti`, título "Chamados TI", código de `chamados-ti.html` colado no HTML da página.
   - Depois de colar, conferir no Dataverse que ficou `{{ user.id }}` cru (sem `<span data-editorblocktype="Liquid">`).
4. **Aba no menu:** no Studio, Páginas → mostrar "Chamados TI" na navegação principal, ao lado de Pagamento / Reembolso / Fornecedores. Acesso: todos os autenticados (TI é para todos, não só Escritório).

## 3. Fluxos (Power Automate)

1. **ChamadoTI_Novo** (gatilho: linha criada em SolicitacoesChamado)
   - Posta um cartão adaptável no canal da TI no Teams: número, assunto, tipo, urgência, solicitante, link para a linha.
   - Urgente → também menciona a equipe / manda chat.
   - Palavra "teste" na descrição → manda só para o dono do processo (mesmo padrão do CSC).
2. **ChamadoTI_Status** (gatilho: linha alterada, colunas `crf9e_status`, `crf9e_respostati`)
   - Manda chat no Teams para o solicitante (e-mail do contato): "Seu chamado CH-00012 está Em atendimento" + resposta da TI.
   - Resolvido → grava `crf9e_dataresolucao` se vazio e pede a avaliação com link para a página.
   - Conversa agendada → cria a reunião do Teams no calendário do atendente com o solicitante.

## 4. Onde a TI atende

Opção simples: um app baseado em modelo "Chamados TI" (visão de quadro por status, formulário com Resposta, Responsável, Observação interna). Ou uma tela no APP Financeiro / app canvas próprio. Recomendação: app baseado em modelo, sai pronto em minutos.

## 5. Agente no Teams (Copilot Studio)

**É possível.** Caminho recomendado:

1. Copilot Studio, ambiente CSC Prod → novo agente "TI NETZ".
2. Tópico "Abrir chamado": o agente conversa e preenche os campos (tipo, tema, assunto, descrição, quando, urgência, se quer conversar e quando). Com orquestração generativa, a pessoa escreve livre ("meu outlook não abre desde cedo") e o agente deduz tipo/tema e pergunta só o que falta.
3. Ação: fluxo (ou conector Dataverse) que
   - acha o contato pelo e-mail do usuário do Teams (`System.User.Email` → `contact.emailaddress1`); se não existir, cria;
   - cria a linha com `crf9e_origem = Teams`;
   - devolve o número `CH-xxxxx`.
4. Tópico "Meus chamados": lista os últimos chamados e o status.
5. Print: o usuário pode mandar a imagem na conversa; o fluxo grava em `crf9e_anexo`.
6. Publicar no canal **Teams e Microsoft 365**, liberar no Centro de administração do Teams (app da organização) e fixar para todos.

Pontos para decidir:
- **Licença:** Copilot Studio cobra por mensagens (pacote ou pague pelo uso no ambiente). Verificar se a NETZ já tem capacidade.
- Avisos de volta ("seu chamado foi resolvido") podem vir pelo próprio agente (notificação proativa via fluxo) ou pelo chat do Flow bot.
- Alternativa sem Copilot Studio: fluxo com cartão adaptável no Teams (formulário dentro do chat). Funciona, mas não é conversa.
