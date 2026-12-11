# Chamados TI: fluxos de aviso no Teams

Dois fluxos de nuvem no ambiente **CSC Prod**, na mesma solução dos outros (ou em Meus fluxos).
Conectores: **Microsoft Dataverse** (a mesma conexão dos fluxos do CSC) e **Microsoft Teams**.

Antes de começar, defina:
- **Equipe e canal da TI** no Teams (ex.: equipe "TI", canal "Chamados"). Os cartões de chamado novo vão para lá.
- **URL do portal:** o endereço do site + `/chamados-ti`. Abaixo aparece como `<PORTAL>`.
- **Link interno da TI:** `https://orga10912f2.crm2.dynamics.com/main.aspx?pagetype=entityrecord&etn=crf9e_solicitacaochamado&id=<id>`

Expressões úteis (iguais nos dois fluxos):

| Para quê | Expressão |
|---|---|
| Rótulo de uma escolha | `triggerOutputs()?['body/crf9e_tipo@OData.Community.Display.V1.FormattedValue']` (troque `crf9e_tipo` por `crf9e_categoria`, `crf9e_prioridade`, `crf9e_status`, `crf9e_origem`…) |
| Data em horário de Brasília | `if(empty(triggerOutputs()?['body/crf9e_dataocorrencia']), '-', convertFromUtc(triggerOutputs()?['body/crf9e_dataocorrencia'], 'E. South America Standard Time', 'dd/MM/yyyy HH:mm'))` |
| Id da linha | `triggerOutputs()?['body/crf9e_solicitacaochamadoid']` |
| É teste | `contains(toLower(coalesce(triggerOutputs()?['body/crf9e_descricao'], '')), 'teste')` |

---

## Fluxo 1: `ChamadoTI_Novo`

Avisa a TI no canal e confirma para quem abriu.

1. **Gatilho:** Dataverse → *Quando uma linha é adicionada, modificada ou excluída*
   - Tipo de alteração: **Adicionado**
   - Nome da tabela: **Solicitações de Chamado**
   - Escopo: **Organização**
2. **Obter solicitante:** Dataverse → *Obter uma linha por ID*
   - Tabela: **Contatos**
   - ID: `triggerOutputs()?['body/_crf9e_solicitante_value']`
   - Selecionar colunas: `fullname,emailaddress1`
3. **Compor `EhTeste`:** a expressão "É teste" da tabela acima.
4. **Compor `Cartao`:** o cartão adaptável abaixo, no fim deste arquivo.
5. **Condição** `outputs('EhTeste')` é igual a `true`
   - **Sim:** Teams → *Postar cartão em um chat ou canal*: Postar como **Bot de fluxo**, Postar em **Chat com o bot de fluxo**, Destinatário = o dono do processo (o seu e-mail), Cartão = `outputs('Cartao')`.
   - **Não:** Teams → *Postar cartão em um chat ou canal*: Postar como **Bot de fluxo**, Postar em **Canal**, Equipe = TI, Canal = Chamados, Cartão = `outputs('Cartao')`.
6. **Urgente** (opcional, dentro do "Não"): Condição `triggerOutputs()?['body/crf9e_prioridade']` é igual a `223870003` → Teams → *Postar mensagem em um chat ou canal* no mesmo canal, com `@TI` (marca da equipe) e o texto "Chamado URGENTE: CH-…".
7. **Confirmação para o usuário:** Teams → *Postar mensagem em um chat ou canal*, Postar como **Bot de fluxo**, Postar em **Chat com o bot de fluxo**, Destinatário `outputs('Obter_solicitante')?['body/emailaddress1']`:
   > Recebemos seu chamado **@{triggerOutputs()?['body/crf9e_numerochamado']}** (@{triggerOutputs()?['body/crf9e_titulo']}). Acompanhe em <PORTAL>/chamados-ti

   Se o e-mail do contato estiver vazio, a ação falha e só ela fica vermelha. Para isso não acontecer, configure a ação para rodar mesmo depois de falha (Configurar execução após).

---

## Fluxo 2: `ChamadoTI_Status`

Avisa o solicitante quando a TI muda o status ou responde, e avisa a TI quando o usuário cancela.

1. **Gatilho:** Dataverse → *Quando uma linha é adicionada, modificada ou excluída*
   - Tipo de alteração: **Modificado**
   - Tabela: **Solicitações de Chamado**, Escopo: **Organização**
   - **Selecionar colunas:** `crf9e_status,crf9e_respostati`. Isso é importante: a avaliação, a data de resolução e as outras colunas não disparam o fluxo, então ele não entra em loop.
2. **Obter solicitante:** igual ao fluxo 1.
3. **Alternar (Switch)** em `triggerOutputs()?['body/crf9e_status']`:
   - **Caso `223870006` (Cancelado):** posta no canal da TI: "Chamado @{numerochamado} foi cancelado." Depois → *Encerrar* (Êxito).
   - **Caso `223870005` (Resolvido):** Condição: `empty(triggerOutputs()?['body/crf9e_dataresolucao'])` é igual a `true` → Dataverse → *Atualizar uma linha*, com Resolvido em = `utcNow()`.
   - **Caso `223870004` (Conversa agendada)**, só se `crf9e_querconversar` = true e `crf9e_dataconversa` estiver preenchida: Teams → *Criar uma reunião do Teams*
     - Calendário: o da conta da conexão (a TI)
     - Assunto: `Chamado @{numerochamado}: @{titulo}`
     - Início: `crf9e_dataconversa`, Fim: `addMinutes(triggerOutputs()?['body/crf9e_dataconversa'], 30)`, Fuso: **(UTC-03:00) Brasília**
     - Participantes obrigatórios: e-mail do solicitante
4. **Aviso ao solicitante** (fora do Switch, roda para todos os status menos Cancelado): Teams → *Postar cartão em um chat ou canal*, Bot de fluxo, Chat com o bot de fluxo, Destinatário = e-mail do solicitante, Cartão:

```json
{
  "type": "AdaptiveCard", "version": "1.4",
  "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
  "body": [
    { "type": "TextBlock", "text": "Atualização do seu chamado @{triggerOutputs()?['body/crf9e_numerochamado']}", "weight": "Bolder", "size": "Medium", "wrap": true },
    { "type": "TextBlock", "text": "@{triggerOutputs()?['body/crf9e_titulo']}", "wrap": true, "isSubtle": true },
    { "type": "FactSet", "facts": [
      { "title": "Status", "value": "@{triggerOutputs()?['body/crf9e_status@OData.Community.Display.V1.FormattedValue']}" },
      { "title": "Responsável", "value": "@{coalesce(triggerOutputs()?['body/crf9e_responsavel'], '-')}" }
    ]},
    { "type": "TextBlock", "text": "@{coalesce(triggerOutputs()?['body/crf9e_respostati'], '')}", "wrap": true, "separator": true }
  ],
  "actions": [ { "type": "Action.OpenUrl", "title": "Ver no portal", "url": "<PORTAL>/chamados-ti" } ]
}
```

   Quando o status for Resolvido, troque o título do botão por "Avaliar atendimento" com uma expressão `if(equals(triggerOutputs()?['body/crf9e_status'], 223870005), 'Avaliar atendimento', 'Ver no portal')`.

5. **Teste:** use a mesma condição `EhTeste` antes do passo 4. Se for teste, mande o cartão para o dono do processo em vez do solicitante.

---

## Cartão do chamado novo (fluxo 1, passo 4)

```json
{
  "type": "AdaptiveCard", "version": "1.4",
  "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
  "body": [
    { "type": "TextBlock", "text": "Novo chamado @{triggerOutputs()?['body/crf9e_numerochamado']}", "weight": "Bolder", "size": "Medium",
      "color": "@{if(equals(triggerOutputs()?['body/crf9e_prioridade'], 223870003), 'Attention', 'Default')}" },
    { "type": "TextBlock", "text": "@{triggerOutputs()?['body/crf9e_titulo']}", "wrap": true, "weight": "Bolder" },
    { "type": "FactSet", "facts": [
      { "title": "Solicitante", "value": "@{outputs('Obter_solicitante')?['body/fullname']}" },
      { "title": "Tipo", "value": "@{triggerOutputs()?['body/crf9e_tipo@OData.Community.Display.V1.FormattedValue']}" },
      { "title": "Tema", "value": "@{triggerOutputs()?['body/crf9e_categoria@OData.Community.Display.V1.FormattedValue']}" },
      { "title": "Urgência", "value": "@{triggerOutputs()?['body/crf9e_prioridade@OData.Community.Display.V1.FormattedValue']}" },
      { "title": "Quem é afetado", "value": "@{coalesce(triggerOutputs()?['body/crf9e_impacto@OData.Community.Display.V1.FormattedValue'], '-')}" },
      { "title": "Quando", "value": "@{if(empty(triggerOutputs()?['body/crf9e_dataocorrencia']), '-', convertFromUtc(triggerOutputs()?['body/crf9e_dataocorrencia'], 'E. South America Standard Time', 'dd/MM/yyyy HH:mm'))}" },
      { "title": "Conversa pedida", "value": "@{if(equals(triggerOutputs()?['body/crf9e_querconversar'], true), convertFromUtc(triggerOutputs()?['body/crf9e_dataconversa'], 'E. South America Standard Time', 'dd/MM/yyyy HH:mm'), 'Não')}" },
      { "title": "Origem", "value": "@{triggerOutputs()?['body/crf9e_origem@OData.Community.Display.V1.FormattedValue']}" }
    ]},
    { "type": "TextBlock", "text": "@{replace(coalesce(triggerOutputs()?['body/crf9e_descricao'], ''), '\"', '''')}", "wrap": true, "separator": true }
  ],
  "actions": [
    { "type": "Action.OpenUrl", "title": "Abrir chamado",
      "url": "https://orga10912f2.crm2.dynamics.com/main.aspx?pagetype=entityrecord&etn=crf9e_solicitacaochamado&id=@{triggerOutputs()?['body/crf9e_solicitacaochamadoid']}" }
  ]
}
```

Dica: aspas duplas na descrição quebram o JSON do cartão. O `replace` acima troca essas aspas por aspas simples. Use o mesmo `replace` na resposta da TI, no cartão do fluxo 2.

---

## Pendente (aplicar quando a licença Premium sair)

A página passou a gravar o horário da reunião com início e fim: `crf9e_dataconversa` (início) e `crf9e_dataconversafim` (fim). Quando dá exatamente 30 min, é um horário exato. Quando dá mais, é um intervalo em que a pessoa está livre. Telefone, local, atendimento, empresa e urgência saíram do formulário. A urgência quem define é a TI.

- `ChamadoTI_Novo`, cartão: tirar o fato "Telefone" e trocar "Conversa pedida" por "Reunião pedida" com
  `concat(convertFromUtc(crf9e_dataconversa,'E. South America Standard Time','dd/MM/yyyy'),' das ',HH:mm do início,' às ',HH:mm de crf9e_dataconversafim)`.
- `ChamadoTI_Status`, lembrete de Conversa agendada: mesmo texto de horário.
- Nos dois fluxos, trocar o link `https://cscsantorini.powerappsportals.com/chamados-ti` por `https://cscsantorini.powerappsportals.com/Chamados`, que é a URL real da página.
