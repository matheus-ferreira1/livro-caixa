# User stories

Each story's heading shows its status and phase, as tracked in [Project status & roadmap](status.md). Each story becomes its own `feat/` branch and PR.

Shared rules:
- `partnerName` is `settings.partnerName.trim() || "Companheira"`. `partnerShare` is an integer from 0 to 100 (default 50).
- Money is shown with `Intl` in the instance currency; the default is pt-BR BRL (`R$ 1.234,56`), and US-12 adds USD (`$1,234.56`), EUR (`1.234,56 €`) and GBP (`£1,234.56`). Signed values are shown as `+ R$ x` / `− R$ x`.
- Type meta:
  - receita: "Receita", sign `+`, `#136B4A` on `#E3F1EA`
  - despesa: "Despesa", sign `−`, `#A8401A` on `#FBE9E0`
  - acerto: "Acerto", sign `+`, `#2A4FB8` on `#E5EBFA`
- Month labels use full pt-BR month names ("Outubro 2026"). Weekday abbreviations are `dom seg ter qua qui sex sáb`.
- Toasts disappear after 2.8 s.

## Phase 1 — done

### US-01 Sign in — ✅ Done (Phase 1, PR #1)
As the instance owner, I want to sign in with the account my admin created, so my data is protected.

- Split layout. On the **left** is a dark panel (`#17201C`) with faint horizontal ruled lines every 44px (`rgba(159,216,190,0.09)`), containing:
  - the logo (ledger icon in mint) and "Livro-caixa"
  - h1 "Suas finanças, no seu servidor."
  - the paragraph "Lançamentos, contas divididas e acerto do mês num app que você mesmo hospeda. Os dados ficam só na sua instância."
  - three bullets with icons:
    - "Roda em Docker, local ou em qualquer servidor"
    - "Código aberto, sem conta em serviço de terceiros"
    - "Acesso protegido por login em cada instância"
  - the footer "Livro-caixa · self-hosted"

  On the **right** is the form (max 400px) with h2 "Entrar" and the subtitle "Use a conta criada na sua instância." The two halves stack on narrow screens.
- Fields:
  - "E-mail" (placeholder "voce@exemplo.com", `autocomplete=username`)
  - "Senha" with a show/hide icon button (aria "Mostrar senha" / "Ocultar senha", `aria-pressed`)
  - the checkbox "Manter conectado neste dispositivo", checked by default
- Validation, in order:
  - an empty field gives "Informe e-mail e senha."
  - an invalid e-mail gives "Digite um e-mail válido."
  - wrong credentials give "E-mail ou senha incorretos." The message is generic and never reveals whether the e-mail exists. The password field is cleared.
- **After 5 failed attempts, logins are locked for 60 s** and the error reads "Muitas tentativas. Tente de novo em {N} s." The lockout is enforced by the server.
- Error state: an alert banner (`#FBE9E0` / `#A8401A`, circle-alert icon), and the input borders turn `#A8401A`. Typing clears the error.
- While submitting, the button reads "Entrando…" with bg `#4A544F` and is disabled.
- "Esqueceu a senha?" (blue link button, `aria-expanded`) reveals the info box "Como cada instância é hospedada por você, a senha é redefinida pelo administrador do servidor, com o comando de redefinição do container."
- Footnote with a lock icon: "Ainda sem conta? O primeiro acesso é criado pelo administrador ao configurar a instância."
- On success, the user lands on **Visão geral**.
- "Manter conectado" checked gives a persistent session cookie (30 days); unchecked gives a browser-session cookie. The cookie is httpOnly and SameSite=Lax.

### US-02 Sign out and the app shell — ✅ Done (Phase 1, PR #1)
- Dark header (`#17201C`, min-height 64px) with the logo and "Livro-caixa".
- Nav (aria "Principal"). The nav is "Visão geral", "Lançamentos", "Patrimônio", "Resumo mensal", "Configurações". The active item has bg `#2C3832`, white text and `aria-current="page"`; inactive items use `#C9D3CD`.
- User menu button: a mint avatar with initials plus a chevron (aria "Conta de {nome}", `aria-haspopup=menu`). It opens a 264px white panel with:
  - the avatar, the name and the e-mail (ellipsis)
  - "Configurações"
  - "Sair" in `#A8401A`
- Clicking outside closes the menu.
- Sign out returns to the login screen with the notice "Você saiu da sua conta." (`#E3F1EA` / `#136B4A`, check icon).
- The display name comes from the user record. Initials are the first letters of the first two words, or the first two letters when the name is one word.

### US-03 Browse the month — ✅ Done (Phase 1, PR #2)
As a user, I want to see one month of entries with totals, so I know where the month stands.

- Header:
  - the segmented control "Por mês | Todos" (aria "Modo de exibição")
  - month navigation: 44px outline buttons "Mês anterior" / "Próximo mês" around h1 `{Mês AAAA}`, 32px bold
  - on the right, the primary button "Novo lançamento" (plus icon). "Gerar recorrentes" (outline) and "Gerar acerto" (blue outline) appear here too.
- Four tiles. Each white tile has a 14px radius, a colored dot and label, a 26px mono value and a 13px muted sub-line. The tiles read only the viewed month:
  1. "Receitas" (`#136B4A`): confirmed receitas. Sub-line: "Previsto no mês: {all receitas}".
  2. "Despesas" (`#A8401A`): confirmed despesas. Sub-line: "Previsto no mês: {all despesas}".
  3. "Acerto a receber" (`#2A4FB8`): `max(0, partner − received)`. Sub-line: "Recebido de {partnerName}: {received}".
  4. "Saldo realizado" (dark tile): `confirmed receitas + received − confirmed despesas`. The value turns `#F2A27E` when negative. Sub-line: "Projetado no fim do mês: {all receitas + max(partner, received + scheduled) − all despesas}".

  Here `partner = round(sum of split despesas in the month, previstos included × share%)`, `received` is the sum of confirmed acertos, and `scheduled` is the sum of unconfirmed acertos.
- Filters:
  - type segment "Todos | Receitas | Despesas | Acertos" (aria "Filtrar por tipo")
  - status segment "Todos | Confirmados | Previstos" (aria "Filtrar por status")
  - search input with a search icon, placeholder "Buscar descrição ou observação" and a visually hidden label "Buscar lançamentos". It matches description and note, case-insensitive.
- Table (white card, horizontal scroll, min-width 1120px). Grid columns are `76px 1fr(min 220) 170px 104px 100px 136px 140px 92px`. The header row (`#F8F9F6`, 12px uppercase) reads "Data", "Descrição", "Categoria", "Tipo", "Dividido", "Status", "Valor", "Ações". Each row:
  - Data: mono `dd/mm`, with the weekday below.
  - Descrição: bold, with a recurring icon (aria "Recorrente") when recurring, and the note below in muted text.
  - Categoria: a 10px color square and the name. Acertos show "Acerto"; entries without a category show "Sem categoria" (`#9AA29D`).
  - Tipo: a pill.
  - Dividido: despesas get a toggle button "Sim"/"Não" (aria "Conta dividida: sim/não", `aria-pressed`; on: bg `#E6E9E3`, border `#C9CEC6`). Other types show "—".
  - Status: a toggle pill. Confirmed is a check icon plus "Confirmado" (green, solid border). Pending is a clock icon plus "Previsto" (amber, dashed border). Aria: "{Status}, clique para alternar".
  - Valor: right-aligned mono `{sign} R$ x` in the type color.
  - Ações: icon buttons "Editar {descrição}" (pencil) and "Excluir {descrição}" (trash, `#A8401A`).
- Clicking the trash expands an inline confirmation under the row. The row bg turns `#FBF3EF`, with the text "Excluir “{descrição}”? Esta ação não pode ser desfeita.", "Cancelar" and "Excluir" (destructive). Confirming deletes the entry and shows the toast "Lançamento excluído".
- Month mode sorts by date ascending by default. Header sort buttons exist for Data, Descrição and Valor. Each has an arrow icon when active and the aria "Ordenar por {coluna}, crescente/decrescente". A new sort column starts with this direction: date asc in month mode or desc in Todos, description asc, value desc.
- Empty state: "Nenhum lançamento encontrado", then "Ainda não há lançamentos neste mês." or "Nenhum lançamento corresponde aos filtros.", then the button "Novo lançamento".
- Footer band: "{shown} de {total} lançamentos", and mono "Entradas {receitas+acertos}" (green) and "Saídas {despesas}" (red) for the filtered rows.
- Mode, month and filters are kept in the URL.

### US-04 Browse all entries — ✅ Done (Phase 1, PR #2)
- "Todos" switches to h1 "Todos os lançamentos", sorts by date descending and hides the month navigation.
- Tiles:
  - "Receitas filtradas"
  - "Despesas filtradas"
  - "Acertos filtrados"
  - dark "Saldo dos resultados" (`receitas + acertos − despesas`)

  The first three show the period name as their sub-line. The dark tile's sub-line is "{n} lançamento(s) encontrado(s)".
- Filter card:
  - "Período" segment: "Todo período", "Este ano", "Últimos 12 meses", "Personalizado". "Personalizado" reveals the date inputs "De" and "Até".
  - "Categoria" chips: "Todas", every category (receitas first, then despesas, each sorted by name), and "Sem categoria (acertos)". Chips are pill shaped; the active one has border `#17201C` and bg `#F4F5F1`.
- Dates show the year (`dd/mm/aa`).
- When sorted by date, rows are grouped by month. Each group header (`#F4F5F1`) shows the month label, "{n} lançamento(s)", the signed net (green or red) and the small button "Abrir mês" (aria "Abrir {Mês} na visão por mês"), which switches to month mode on that month.
- Pager:
  - "Mostrando {a}–{b} de {n}", or "Nenhum resultado"
  - page size segment "25 | 50 | 100" followed by "por página"
  - prev/next arrows ("Página anterior" / "Próxima página")
  - page buttons in mono, laid out as `1 … 4 5 6 … 12`; the current page is ink with `aria-current`
- Any filter change resets the list to page 1.
- Empty hint: "Nenhum lançamento corresponde aos filtros e ao período escolhidos."

### US-05 Create and edit an entry — ✅ Done (Phase 1, PR #3)
- "Novo lançamento" opens a right-side **sheet** (480px). The title is "Novo lançamento", or "Editar lançamento" when editing; the close button has the aria "Fechar".
- Fields:
  - "Tipo": a 3-column grid of "Receita / Despesa / Acerto". The active button gets the type's bg, color and border. Changing the type resets the category to the first category of that type and clears "split" unless the new type is despesa.
  - Acerto only: the info note "Acerto é o valor recebido de {partnerName} referente às contas divididas do mês. Não entra como receita."
  - "Data" (date input) and "Valor (R$)" (mono, right-aligned, placeholder "0,00"), side by side.
  - "Descrição", placeholder "Ex.: Conta de luz".
  - "Categoria" chips filtered by type, not shown for acertos. With the link "Gerenciar categorias".
  - "Observação" (marked "Opcional"): a textarea, placeholder "Ex.: leitura de 12/09 a 11/10".
  - Options box with checkboxes:
    - "Conta dividida": despesa only. Description: "Entra no cálculo do acerto com {partnerName} ({share}% para {partnerName})."
    - "Recorrente": not for acerto. Description: "Acontece todo mês. Será sugerido ao gerar os recorrentes do mês seguinte."
    - "Confirmado". Description: "Marque quando o valor já tiver saído ou entrado. Desmarcado, fica como previsto."
- Defaults: type despesa, the first despesa category, the date today if today falls in the viewed month (otherwise day 1 of that month), and every checkbox unchecked.
- Validation, in order; the first error is shown in `#A8401A` above the footer:
  1. "Informe a data."
  2. "Informe a descrição."
  3. "Informe um valor maior que zero."
  4. "Escolha uma categoria." (not for acertos)
- Values parse pt-BR input: `1.234,56`, `180`, `R$ 10,5`.
- Saving trims the description and note. An acerto is saved with no category, no split and no recurrence. `split` is kept only for despesas.
- A recurring entry gets a `seriesId`. The `seriesId` is kept when recurrence is later switched off, so history stays linked.
- After saving, the sheet closes, the list jumps to the month of the saved date, and the toast reads "Lançamento adicionado" or "Lançamento atualizado".
- Footer (`#F8F9F6`): "Cancelar" and the primary "Adicionar lançamento", or "Salvar alterações" when editing.
- Edit (pencil) opens the same sheet prefilled. The value is shown as `0,00`.

## Phase 2 — done

### US-11 Settings (Configurações) — ✅ Done (Phase 2, PRs #13, #49)
- Eyebrow "Preferências", h1 "Configurações".
- **Categorias**
  - Intro: "Categorias organizam receitas e despesas. Acertos não usam categoria. Uma categoria em uso não pode ser excluída, só renomeada."
  - Create form:
    - "Nova categoria" (placeholder "Ex.: Pets, Academia, Gás")
    - "Tipo": Receita / Despesa
    - "Cor": 8 palette swatches, aria "Cor 1…8"
    - "Adicionar"
  - Errors: "Dê um nome para a categoria." and, for a case-insensitive duplicate within the type, "Já existe uma categoria com esse nome nesse tipo."
  - Toast on create: "Categoria “{nome}” criada"
  - Lists: one card each for "Receitas" and "Despesas", with "{n} categorias" and per-item usage ("{n} lançamentos" or "Sem lançamentos").
  - Each list scrolls inside its card after 8 rows (region aria "Lista de receitas" / "Lista de despesas"), so the page never grows with the catalog.
  - Once a list has more than 8 categories, a search field (label "Buscar categorias", placeholder "Buscar pelo nome") above both cards filters them by name, ignoring case and accents. Each card's count shows its matches; a card with none shows "Nenhuma categoria encontrada para “{busca}”". Creating a category clears the search, and the row being edited stays in the list whatever the query.
  - Inline edit changes the name and color; the type cannot be changed. Toast: "Categoria atualizada".
  - Deleting is blocked while the category is in use, with the title "{nome} está em uso e não pode ser excluída". Otherwise it deletes immediately, with the toast "Categoria “{nome}” excluída".
- **Divisão de contas**
  - Intro: "Define quem divide as contas marcadas como “dividido” e a parte de cada um. É a base do cálculo do acerto."
  - "Nome do(a) companheiro(a)"
  - the slider "Parte de {partnerName} nas contas divididas": 0–100, step 5
  - example box: "Exemplo: numa conta dividida de R$ 100,00, {partnerName} paga {x} e você paga {y}."
- Both the nav item and the user-menu item "Configurações" open this page. The form's "Gerenciar categorias" link also lands here.

## Phase 3 — done

### US-06 Generate the settlement (Gerar acerto) — ✅ Done (Phase 3, PR #14)
- A dialog (1000px, bg `#F4F5F1`) titled "Acerto de contas", with the sub-line "{Mês AAAA} · contas divididas com {partnerName}".
- Left column, labeled "Resumo para print":
  - a card with a dark header showing "Acerto · {Mês}", "Valor a acertar por {partnerName}" and the 34px mono balance
  - a table with the columns "Conta", "Total" and "Parte {partnerName}". Each item shows `dd/mm · categoria` and " · previsto" when pending.
  - when there are no items: "Nenhuma conta dividida neste mês."
  - totals: "Total das contas divididas", "Minha parte ({100−share}%)", "Parte de {partnerName} ({share}%)", plus "Já recebido − x" and "Já registrado como previsto − x" when they apply
  - footnote: "Divisão {a}% / {b}% · {n} contas · inclui previstas | só confirmadas"
- Calculation:
  - Items are the split despesas of the month. Pending ones count only when the checkbox "Incluir contas previstas" (default on) is checked; its hint reads "Útil para avisar o valor antes de todas as contas vencerem."
  - `partner = total × share%`
  - `balance = max(0, partner − received − scheduled)`
- "Mensagem em texto": the WhatsApp-ready text from `buildShareText`, shown in a mono `<pre>`.
- Buttons:
  - "Copiar texto": becomes "Copiado!" for 3 s. On failure: "Não foi possível copiar automaticamente. Selecione o texto acima e copie."
  - "Enviar no WhatsApp": opens `https://wa.me/?text=…`
- Blue box: "Quando {partnerName} enviar o valor" / "Registre o acerto como previsto agora e marque como confirmado quando o dinheiro cair." The button "Registrar acerto de {balance}" creates a pending acerto on the month's last day, described "Acerto das contas divididas", with the note "{partnerName} · {n} contas de {Mês}". Toast: "Acerto registrado como previsto. Confirme quando receber." When the balance is 0, the button is disabled and reads "Acerto do mês já registrado".

### US-07 Generate recurring entries (Gerar recorrentes) — ✅ Done (Phase 3, PR #15)
- Candidates: for each `seriesId`, take the latest occurrence before the month. It is a candidate when it is still `recurring`, is not an acerto, and the series has no entry in the month yet. The candidate's day is the source's day, capped at the month's last day, and its value is the source's value.
- Banner (month mode only, `#E5EBFA` / `#1F3C8F`):
  - text: "1 lançamento recorrente ainda não foi gerado para {Mês}." or "{n} lançamentos recorrentes ainda não foram gerados para {Mês}."
  - sub-line: "Eles entram como previstos, com data e valor do último mês, para você ajustar."
  - buttons: "Agora não" dismisses the banner for that month; "Revisar e gerar" opens the dialog.
- Dialog (1040px) titled "Gerar lançamentos recorrentes", with the sub-line "{Mês} · a partir da última ocorrência de cada lançamento recorrente".
  - Intro: "Os lançamentos entram como **previstos**, sem observação. …"
  - Table with a select-all checkbox and the columns "Lançamento" (with category and " · dividida"), "Tipo", "Data" (limited to the month), "Valor (R$)" and "Último lançado". Unchecked rows are shown at 50% opacity.
  - Footer: "{x} de {n} selecionados", "+ receitas", "− despesas".
  - Button: "Gerar {n} lançamento(s)", disabled when nothing is selected.
  - Errors: "Selecione ao menos um lançamento." and "Revise “{descrição}”: a data deve ser em {Mês} e o valor maior que zero."
  - Empty state: "Tudo em dia" / "Todos os lançamentos recorrentes já estão em {Mês}."
- Generated entries are pending, with an empty note and `recurring: true`, and keep their `seriesId`. Toast: "{n} lançamento(s) gerado(s) como previstos".

## Phase 4 — done

### US-08 Monthly summary (Resumo mensal) — ✅ Done (Phase 4, PR #17)
- Eyebrow "Resumo mensal". Year navigation ("Ano anterior" / "Próximo ano") around a mono h1 with the year.
- Mode segment "Realizado | Com previstos". The hint reads "Só lançamentos confirmados." or "Inclui previstos e o acerto esperado das contas divididas."
- `monthSummary`:
  - "Realizado" counts confirmed entries only; "Com previstos" counts all of them
  - in "Com previstos", `acertos = max(sum of acertos, expected partner share)`
  - `balance = receitas + acertos − despesas`
- KPI tiles:
  - "Receitas no ano", sub-line "Mais {acertos} em acertos"
  - "Despesas no ano", sub-line "Média de {x} por mês"
  - "Média de balanço mensal", sub-line "Em {n} meses com lançamentos" or "Nenhum mês com lançamentos"
  - dark "Acumulado no ano", sub-line "Melhor mês: {Mês} ({balanço})" or "Sem lançamentos no ano"
- Chart "Balanço por mês": diverging bars around zero. Positive bars are `#136B4A`, or `#86BFA5` when the month has pending entries. Negative bars are `#C2561F`, or `#E8A887` when pending. The legend reads "Sobrou", "Faltou", "Mês com previstos". The current calendar month is highlighted.
- Table:
  - columns: "Mês", "Receitas", "Despesas", "Acertos", "Balanço", "Acumulado" (running total with a small bar), "Situação"
  - Situação is "Sem lançamentos", "Em aberto" (dashed amber) or "Fechado" (green)
  - the current month gets the badge "Atual"
  - each row's chevron "Ver lançamentos de {Mês}" opens that month
  - the last row is "Total {ano}"
- Footnote: "Balanço = receitas + acertos − despesas. O acerto entra no balanço porque compensa a parte das contas divididas que você pagou, mas não conta como receita."

## Phase 5 — done

### US-09 Dashboard (Visão geral) — ✅ Done (Phase 5, PR #19)
- Same month navigation and "Realizado | Com previstos" mode as US-08. The hint reads "Só lançamentos confirmados." or "Inclui previstos e o acerto esperado."
- KPI tiles; each delta is colored good, bad or neutral and shows an arrow:
  - **"Balanço do mês"**, hint "Receitas + acertos − despesas".
    - Delta: "{R$} a mais/a menos que {Mês anterior}".
    - Otherwise "Sem lançamentos no mês" or "Sem dados de {Mês}".
  - **"Taxa de poupança"** (`balance/receitas`), hint "Parte da receita que sobrou".
    - Delta: "±X,X p.p. vs média de 12 meses", or "Sem média para comparar".
  - **"Gasto líquido"** (`despesas − acertos`), hint "Despesas menos o acerto de {partnerName}".
    - Within ±3% of the 12-month average: "Na média dos últimos 12 meses".
    - Otherwise "X% acima/abaixo da média de 12 meses". Above the average is bad.
  - **"Acumulado no ano"**, hint "Janeiro a {Mês} de {AAAA}".
    - Delta: "Média de {x} por mês".
- "Receitas e despesas · últimos 12 meses":
  - paired bars, receitas `#1A6E4E` and despesas `#E8894A`, with the acerto stacked on the receitas bar as a blue segment (`#2A4FB8`, with a dark line above it as a non-color cue); this departs from the prototype and was approved
  - "nice" y-axis ticks, up to the larger of receitas + acertos and despesas
  - a strip under the bars with ▲ / ▼ / · and the signed compact balance of each month with data (only the glyph below 1024px; a balance that rounds to zero in the compact text shows · and 0); the viewed month's column is tinted, translucent so the gridlines show through
  - legend: Receitas, Despesas, Acertos, Sobrou, Faltou; hint "Barra azul: acerto recebido. Abaixo de cada mês, o balanço do mês (receitas + acertos − despesas)."
  - hover tooltip with Receitas, Despesas, Acertos and Balanço; "Sem lançamentos" for an empty month
  - each month's aria label ends with "sobrou" or "faltou" (nothing when the balance is zero)
  - the button "Ver tabela" opens US-08 for that year
- "Despesas por categoria":
  - donut (top 6 plus "Outras (n)"), comparing {Mês} with the average of the previous 12 months
  - the center shows "Total de despesas" and the count; on hover, the category and its percentage
  - legend deltas: "Na média" within ±3%, otherwise "X% vs média"; "Sem histórico" when there is no history
  - empty state: "Nenhuma despesa em {Mês} com o filtro atual."
- "Em aberto no mês":
  - shows the pending entries (up to 5) with a relative due label: "Atrasado", "Hoje", "Amanhã" or "Em N dias", amber within 3 days
  - each entry has a "Confirmar" button; toast "“{descrição}” confirmado"
  - "Ver mais {n} previstos" opens Lançamentos filtered to Previstos
  - the US-07 banner appears here as well
  - empty state: "Nada pendente em {Mês}."
- "Acerto com {partnerName}":
  - badge: "Sem contas divididas", "Quitado", "Parcial" or "Pendente"
  - the pending amount in blue, followed by "a receber de {esperado} esperados"
  - progress bar, then "{recebido} recebido · {n} contas divididas ({total})"
  - "Abrir acerto" opens US-06

## Phase 6 — done

### US-10 Net worth (Patrimônio) and monthly closing (Fechamento) — ✅ Done (Phase 6, PRs #20, #21, #22)
- Assets: `{ institution, name, assetClass, pricing: 'auto'|'manual', quantity, avgPrice, price, invested, current, dayChange, updatedAt }`.
  - Classes:

    | Key | Label | Color |
    |---|---|---|
    | reserva | Reserva | `#2A78D6` |
    | tesouro | Tesouro Direto | `#EB6834` |
    | garantia | Garantias | `#1BAF7A` |
    | etf | ETFs | `#EDA100` |
    | fii | Fundos imobiliários | `#E87BA4` |
    | cripto | Cripto | `#008300` |
    | cambio | Câmbio | `#6250D6` |
    | conta | Conta e poupança | `#9AA29D` |

  - Auto assets: value is `qty × price` and cost is `qty × avgPrice`. Manual assets: value is `current` and cost is `invested`. A null cost means "result unknown".
- Snapshots: `{ month, total, contributions }`, one per closing.
- Header:
  - the mono total, with "{n} ativos em {m} instituições"
  - the toggle "Modo tranquilo" (default on; hides daily changes), with the hint "Variações diárias ocultas" or "Mostrando variações do dia"
  - the buttons "Novo ativo" and "Fazer fechamento", or a disabled "Fechamento em dia"
- The closing opens on the 25th of the open month, the month after the last snapshot.
  - Banner while open: "O fechamento de {Mês} está disponível." with the button "Fazer fechamento".
  - Otherwise: "Fechamento de {Mês} registrado. O de {Mês} abre em 25/MM e até lá não há nada para atualizar."
- KPI tiles:
  - "Desde o fechamento de {Mês}" (dark)
  - "Fechamento de {Mês}" (aportes · rendimento)
  - "Últimos 12 meses"
  - "Resultado da carteira", with the delta "{±%} de rentabilidade"
- "Evolução mês a mês": bars for the last 11 closings plus the open month, with a tooltip showing patrimônio, variação, aportes and rendimento.
- "Distribuição da carteira": a stacked bar plus a legend, grouped "Por classe" or "Por instituição".
- Assets table:
  - columns: "Ativo", "Qtd.", "Preço médio", "Cotação", "Aplicado", "Atual", "Resultado", "% carteira", "Hoje" (only outside calm mode), "Ações"
  - assets are grouped, with group subtotals
  - each asset has a tag: "Atualizada há…", "Cotação indisponível" or "Manual · dd/mm" (see the quote status decisions)
  - inline removal: "Remover “{nome}” da carteira?"; toast "“{nome}” removido da carteira"
- Asset sheet ("Novo ativo" / "Editar ativo"):
  - "Banco ou corretora", with chips for institutions already used
  - "Ativo"
  - "Classe"
  - "Como o valor é atualizado": "Cotação automática" or "Manual, no fechamento"
  - auto fields: "Quantidade", "Preço médio (R$)", "Cotação atual (R$)"
  - manual fields: "Valor aplicado (R$)", "Valor atual (R$)"
  - errors, in order:
    1. "Informe o banco ou a corretora."
    2. "Informe o nome do ativo."
    3. "Informe uma quantidade maior que zero."
    4. "Informe a cotação atual."
    5. "Preço médio inválido."
    6. "Informe o valor atual."
    7. "Valor aplicado inválido."
  - toasts: "Ativo adicionado à carteira" / "Ativo atualizado"
- Closing dialog "Fechamento de {Mês}":
  - section "1. Valores manuais", with an "Aporte / resgate" and a "Valor atual" for each manual asset
  - section "2. Cotações automáticas", read-only, with each asset's quote status
  - footer totals: "Patrimônio no fechamento", "Variação no mês", "Aportes", "Rendimento"
  - error: "Revise os valores de “{nome}” ({instituição})."
- Registering a closing:
  - updates each manual asset's `current`
  - adds the flow to `invested`; a null `invested` stays null
  - appends a snapshot
  - toast: "Fechamento de {Mês} registrado"

## Phase 7 — done

### US-12 Language and currency — ✅ Done (Phase 7)
As the instance owner, I want to choose the language and the currency, so the app reads the way I do.

- Configurações gets a section "Idioma e moeda" after "Divisão de contas". It is a card like the split section, with two labelled native `<select>`s at least 44px tall. Choices save on their own and reach the whole app at once.
- The choice is instance-wide (the `settings` row), not per user or per browser. Defaults are `pt-BR` and `BRL`, so an existing instance looks as before.
- Language changes only the UI copy: every string, month names, weekday abbreviations, relative labels, asset-class labels, aria labels, toasts, API error messages, the share text of the acerto, `<html lang>` and the word in compact chart labels ("1,2 mil" / "1.2K"). It does not change persisted enum values, routes, category names, entry descriptions, the `dd/mm` date order, the minus sign `−`, or the description stored on an acerto that was already registered.
- Currency changes only how amounts are formatted and typed. No amount is converted. Each currency fixes its number locale: BRL pt-BR (`R$ 1.234,56`), USD en-US (`$1,234.56`), EUR de-DE (`1.234,56 €`), GBP en-GB (`£1,234.56`). Percentages, quantities, the decimal mark in editable fields and the symbol in field labels ("Valor (R$)" becomes "Valor ($)") follow it. Typed amounts are read with the currency's marks: `1.234` is 1234 in BRL and EUR, and is refused in USD and GBP, where `1,234` is 1234.
- Typed quantities follow the same marks. In USD, GBP and EUR a group mark before exactly three digits is thousands (`1,000` is 1000 in USD and GBP, `1.000` is 1000 in EUR, as in a money field), and the other mark is the decimal point (`0,5` is 0.5 in USD). BRL keeps its older rule: `1.000` is 1, because quantities with many decimals are common there and thousands of units are not.
- A foreign-currency holding (class Câmbio) shows ` USD` after its quantity, except in a USD instance, where the currency it holds is not recorded and none is named.
- The sign-in page speaks the instance language, read from the public `GET /api/preferences`.
- Copy, pt-BR:
  - section title "Idioma e moeda"
  - text "Define o idioma da interface e como os valores são exibidos. Os valores não são convertidos."
  - labels "Idioma" (options "Português (Brasil)", "English") and "Moeda" (options "Real brasileiro (R$)", "Dólar americano ($)", "Euro (€)", "Libra esterlina (£)")
- Copy, en:
  - "Language and currency"
  - "Sets the interface language and how amounts are shown. Amounts are not converted."
  - labels "Language" (options "Português (Brasil)", "English") and "Currency" (options "Brazilian real (R$)", "US dollar ($)", "Euro (€)", "Pound sterling (£)")
- English names of the screens: Overview, Entries, Net worth, Monthly summary, Settings. Also Settlement, Recurring, Confirmed / Pending, Income / Expense / Settlement, Split.

### US-13 Dark mode — ✅ Done (Phase 8, PRs #50, #51)
As someone who keeps the books at night, I want a dark theme, so the bright page does not hurt my eyes.

- The app follows the device's light or dark setting by default. Configurações gets a section "Aparência" after "Idioma e moeda", a card with one labelled native `<select>` at least 44px tall. The choice applies at once, without a save, and is kept on this device only (each partner picks their own).
- The ink band (header, phone nav, Saldo tile, chart tooltips, acerto header, login panel) keeps its color in both themes; in dark the page and the cards are lighter than it. Primary buttons turn mint in dark. Category colors are user data and do not change.
- The sign-in page follows the theme too, and the page never shows light before turning dark.
- The project site follows the device's setting, with no control, and shows dark screenshots in dark mode.
- The prototype has no dark mode, so this copy is new:
- Copy, pt-BR:
  - section title "Aparência"
  - text "Escolha entre claro e escuro, ou siga o sistema. Vale só para este aparelho."
  - label "Tema" (options "Sistema", "Claro", "Escuro")
- Copy, en:
  - "Appearance"
  - "Choose light or dark, or follow the system. Applies to this device only."
  - label "Theme" (options "System", "Light", "Dark")

## Phase 9 — done

### US-14 Weekly recurring entries (Recorrente semanal) — ✅ Done (Phase 9, PR #55)
As someone who pays a cleaner who comes every Monday and Friday, I want an entry that repeats on chosen weekdays, so I can generate a month of visits at once instead of fixing every date by hand.

The prototype has no weekly recurrence, so the rules and copy below are new. US-05 and US-07 stay as they are for monthly series.

- **Form (US-05).** When "Recorrente" is checked, a "Frequência" segment appears under it: "Mensal" (default) and "Semanal".
  - "Semanal" shows seven toggle chips with the shared weekday abbreviations, in calendar order `dom seg ter qua qui sex sáb`. Each chip is a button with `aria-pressed` and the full day name as its aria label ("segunda-feira"). The chips sit in a group labelled "Dias da semana".
  - Switching to "Semanal" pre-selects the weekday of the entry's "Data". Changing the date later does not change the chips.
  - The "Recorrente" description follows the frequency: monthly keeps "Acontece todo mês. Será sugerido ao gerar os recorrentes do mês seguinte."; weekly reads "Acontece toda semana nos dias marcados. Será sugerido ao gerar os recorrentes."
  - Validation adds, after "Escolha uma categoria.": "Escolha ao menos um dia da semana." (weekly only).
  - Unchecking "Recorrente" hides the frequency and saves the entry as monthly with no weekdays. The `seriesId` is kept, as in US-05. An acerto is never recurring, so it never has a frequency.
- **Data.** Every entry stores its recurrence: `recurrence_frequency` (`'monthly' | 'weekly'`, default `'monthly'`) and `recurrence_weekdays` (the sorted weekday numbers, `0` = dom … `6` = sáb, as `"1,5"`; null unless weekly). A migration adds both columns with the defaults, so every existing series stays monthly. In the domain this is `recurrence: { frequency: 'monthly' } | { frequency: 'weekly', weekdays: Weekday[] }`.
- **Candidates for month M (US-07).** For each series, the **source** is its latest occurrence on or before the last day of M. Occurrences in later months are ignored, so generating months out of order never hides an earlier one. A series is considered only while its source is `recurring` and not an acerto. The source alone decides the frequency, the weekdays and the value, so editing the latest occurrence changes what every later month generates.
  - Monthly source: the series is a candidate when the source is before M, that is, when the series has no entry in M yet. The date is the source's day, capped at the month's last day. This is US-07's rule, unchanged.
  - Weekly source: the candidates are every date in M that falls on one of the source's weekdays and comes **after the source's date**. Each date is one candidate, with the source's value. When the source is before M, that is every matching date of M.
  - So creating the first visit on Monday the 3rd as weekly offers the rest of that month's Mondays and Fridays, and a month that is already generated offers nothing more. Deleting an occurrence in the middle of a month (a holiday) does not bring it back, because a later occurrence in that month exists. Generating November before October still offers all of October, because November is after October's last day.
  - Switching a monthly series to weekly in M (editing November's entry on the 3rd) makes that entry the source, so the weekly rule offers the rest of November. Switching back to monthly makes the series monthly from that entry on.
  - Known trade-off: deleting the **last** occurrences of a month makes those dates candidates again, until a later occurrence in that month is created. "Agora não" hides them for the month.
  - Dates are computed with the domain date utilities on `YYYY-MM-DD` strings, never `new Date(iso)`.
- **Banner.** The count is of occurrences, so one weekly series can make "9 lançamentos recorrentes ainda não foram gerados para {Mês}." When any candidate is weekly, the sub-line reads "Eles entram como previstos, com o valor da última ocorrência, para você ajustar." Otherwise it stays as in US-07.
- **Dialog (US-07).** A weekly series is one row. Its "Data" cell shows "{n} ocorrência(s)" and the toggle "Ver datas" / "Ocultar datas", which expands a checkbox per date (`seg 02/11`). The dates cannot be edited here: a visit that moved to another day is generated on its planned date and edited afterwards, and it stays in the series. The row's single "Valor (R$)" applies to every checked date. Unchecking every date unselects the row, and checking the row checks every date.
  - "Último lançado" shows the source, as for monthly rows.
  - The footer's "{x} de {n} selecionados", its totals and "Gerar {n} lançamento(s)" count occurrences, not rows.
  - Errors reuse US-07's: "Selecione ao menos um lançamento." and "Revise “{descrição}”: a data deve ser em {Mês} e o valor maior que zero."
  - At 375px the dates stack under the row, like the rest of the dialog.
- **API.** `POST /api/recurring/generate` keeps its body `{ month, items: [{ seriesId, date, valueCents }] }`, and a weekly series sends one item per checked date. The server recomputes the candidates, checks each item against them, and inserts everything in one transaction. The existing 409 ("Esses lançamentos já foram gerados. Atualize a página e revise de novo.") covers every item that no longer matches:
  - Monthly series: matched by `seriesId` alone, at most one item per series, and the item's date only has to be in M, as in US-07 today (the dialog lets the date be edited). A second item for the same series is a 409.
  - Weekly series: matched by `(seriesId, date)`, and each candidate date is used once. A date that is not a candidate, or the same date sent twice, is a 409. This replaces today's one-item-per-series guard for weekly series only, and keeps the protection against a second tab or a double click.
  - `GET /api/recurring/candidates` returns one candidate per date, each with its series' `recurrence`.
- **Entry validation (API).** `POST` and `PUT /api/transactions` accept and return `recurrence`. The zod schema accepts `{ frequency: 'monthly' }` or `{ frequency: 'weekly', weekdays }`, with weekdays as unique integers from 0 to 6, stored sorted.
  - A weekly recurrence with no weekday is a 400 with "Escolha ao menos um dia da semana."
  - Anything else is the generic 400 "Dados inválidos.": weekdays outside 0–6 or repeated, weekdays on a monthly recurrence, or a weekly recurrence on an entry that is not `recurring` or is an acerto.
- Generated weekly entries are pending, with an empty note, `recurring: true`, the series' `seriesId` and the source's recurrence.
- Knock-on: a weekly series adds about nine pending entries a month, which show in Lançamentos, in Visão geral's "Em aberto no mês" and in Resumo's projected mode. That is expected; nothing groups them.
- Out of scope: "every N weeks", an end date for a series, editing every occurrence of a series at once, and editing a weekly date inside the Gerar recorrentes dialog.
- Copy, pt-BR:
  - label "Frequência" (options "Mensal", "Semanal")
  - group label "Dias da semana" (the weekday chips' accessible name)
  - weekday chips: the shared abbreviations; aria "domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"
  - weekly description "Acontece toda semana nos dias marcados. Será sugerido ao gerar os recorrentes."
  - error "Escolha ao menos um dia da semana."
  - banner sub-line "Eles entram como previstos, com o valor da última ocorrência, para você ajustar."
  - dialog "{n} ocorrência(s)", "Ver datas", "Ocultar datas"
- Copy, en:
  - label "Frequency" (options "Monthly", "Weekly")
  - group label "Weekdays" (the weekday chips' accessible name)
  - weekday chips: the catalog's English abbreviations (`Sun Mon Tue Wed Thu Fri Sat`); aria "Sunday" … "Saturday"
  - "Happens every week on the chosen days. Suggested when you generate recurring entries."
  - "Choose at least one weekday."
  - "They are added as pending, with the latest occurrence's amount, for you to adjust."
  - "{n} occurrence(s)", "Show dates", "Hide dates"

## Phase 10 — done

### US-15 Empresa (CNPJ) — ✅ Done (Phase 10, PRs #59, #61, #62, #64, #65) — Superseded by US-16
**Superseded by [US-16](#us-16-empresa-v2-cnpj-livro-caixa-da-empresa---done-phase-11-prs-67-68-69-70-72-74).** Phase 11 replaces this story: its month and revenue data are dropped by migration `008_company_ledger`, its settings stay, and its generate flow, `generated_at`, per-month confirmed flags and the competência receipt date are removed. Kept for history.
As someone moving from MEI to ME (Simples Nacional) who runs a company next to the household, I want to record the company's monthly revenue and see the pró-labore, the dividends and the company costs, so the personal ledger receives only what reaches the personal account.

The prototype has no company area, so the rules and copy below are new. This story is deliberately small: the company has no ledger of its own beyond revenue, and no tax is computed except the DAS and the INSS on the pró-labore, from rates the user types. US-03 to US-13 do not change: Visão geral, Resumo mensal, the acerto and Patrimônio ignore the company.

Context: revenue belongs to the company, and the personal ledger receives only the net pró-labore and the dividends. Invoices are paid in the first business days of the month after the service month (the **competência**).

- **Opt-in (US-11).** Configurações gets an "Empresa" section after "Divisão de contas", with a switch "Ativar área da empresa". While it is off, the `/empresa` route and the nav item "Empresa" (after "Patrimônio") are hidden. Turning it off keeps all data. There is one company per instance. Like the other sections, it saves only its own fields. Fields:
  - "Primeira competência" (month, `YYYY-MM`), required to enable. It cannot change once any competência has data: 400 "A primeira competência não pode mudar depois de registrar uma competência."
  - "Salário mínimo" (cents), the pró-labore floor. The user updates it every January; the code holds no table.
  - "Meses iniciais" (integer 0–12, default 2): how many competências, counted from the first, use the minimum pró-labore.
  - "Alíquota efetiva do DAS" (basis points, typed as a percentage such as `6,00`, given by the accountant) and "Honorários contábeis" (cents). Both are defaults for new competências.
  - Two **receita** categories, "Categoria do pró-labore" and "Categoria dos dividendos". The first time the company is enabled, categories named "Pró-labore" and "Dividendos" are created when none with that name exists, and selected. A category selected here cannot be deleted in Configurações (409 with "{nome} está em uso e não pode ser excluída"), and generate returns 400 "Escolha uma categoria de receita." when either selected category is missing or is not a receita.
  - When the instance currency is not BRL, the section shows a note: the rules assume BRL, and amounts only follow the instance currency for display.
- **Page `/empresa`.** A competência selector (previous / next month, as in Lançamentos), bounded below by the first competência. Opening a month before it is not possible; the previous button is disabled there.
- **Revenue ("Faturamento").** Any number of entries per competência, each with `valueCents > 0` and an optional description (max 200, for example an invoice number or a client). Add, edit and delete.
- **Competência values.** The first write to a competência (saving its values, adding a revenue entry, or generating) creates its record from the settings and the current suggestion; until then `GET` returns those defaults unsaved. "Gerar lançamentos" always reads the stored values. They are then editable only for that competência:
  - DAS rate (basis points) and accounting fee (cents).
  - Gross pró-labore, prefilled with the suggestion. Any value ≥ 0 may be typed.
  - IRRF (optional, default 0). It is typed, never computed.
  - Receipt date, default the first business day (Mon–Fri) of the month after the competência. Holidays are ignored. It is editable.
- **Computed (domain, integer cents, half-up rounding):**
  - revenue = sum of the revenue entries
  - DAS = revenue × DAS rate
  - INSS = 11% of the gross pró-labore (no ceiling)
  - net pró-labore = gross pró-labore − INSS − IRRF
  - dividends = max(0, revenue − DAS − accounting fee − gross pró-labore)
  - shortfall ("valor a cobrir") = the negative part when that subtraction is below 0, shown instead of the dividends
  - total to the personal account = net pró-labore + dividends
- **Fator R.** "Fator R atual" = sum of the gross pró-labore ÷ sum of the revenue over competências M−11 to M, using only what is in the app. It shows "—" when the revenue sum is 0. The target is a fixed 28% (a constant, not a setting), and the page says whether the Fator R is at or above it.
- **Suggested pró-labore.** When M is within the first N competências counted from the first competência, it is the salário mínimo ("Salário mínimo — meses iniciais"). Otherwise it is `max(salário mínimo, ceil((28 × revenue(M−11..M) − 100 × proLabore(M−11..M−1)) / 100))`, the smallest value that keeps the accumulated Fator R at 28% or more ("Mínimo para manter o Fator R em 28%"). The 28 is the named constant `FATOR_R_TARGET_PERCENT`, and the computation runs on integer cents with no float math. It is only a suggestion.
- **Company costs.** DAS, INSS, IRRF (shown only when > 0) and the accounting fee each have a "confirmado" toggle, as the personal entries' previsto / confirmado. They are never entries in the personal ledger and never count in personal totals.
- **Gerar lançamentos.** In one database transaction it creates two pending (`confirmed = false`) receitas in the personal ledger, dated on the receipt date: "Pró-labore {Mês} {Ano}" (the net pró-labore, in the pró-labore category) and "Dividendos {Mês} {Ano}" (the dividends, in the dividends category). Each of the two is skipped when its value is 0; when both are 0, the API answers 400 "Não há valores para gerar." They are never split and never recurring. The competência stores `generatedAt`. Afterwards the button is replaced by "Lançamentos gerados em {data}" and cannot run again. Later edits to the competência do not propagate; corrections are made in Lançamentos. The descriptions are written in the instance language at creation and are user data afterwards.
- **Validation.** Revenue and typed amounts: "Informe um valor maior que zero." (revenue entries); pró-labore, IRRF and accounting accept 0, and a negative or malformed amount is "Informe um valor válido." The IRRF cannot be more than the gross pró-labore minus the INSS: "O IRRF não pode passar do pró-labore menos o INSS." The settings need "Escolha a primeira competência." and "Escolha uma categoria de receita." (each of the two categories). A rate outside 0–100% is "Informe uma alíquota entre 0% e 100%." The description over 200 characters is "A descrição deve ter no máximo 200 caracteres." API errors use the existing `{ error: { code, message } }` shape.
- **Data (migration `007_company`).**
  - `company_settings(id = 1, enabled, first_month, minimum_wage_cents, initial_months, das_rate_bps, accounting_cents, pro_labore_category_id, dividends_category_id)`
  - `company_months(month PK, das_rate_bps, accounting_cents, pro_labore_cents, irrf_cents, receipt_date, das_confirmed, inss_confirmed, irrf_confirmed, accounting_confirmed, generated_at)`
  - `company_revenues(id, month, value_cents > 0, description, created_at)`
- **API.** Every endpoint is behind the session, like the rest. While the company is disabled, everything except `GET` and `PUT /api/company/settings` is a 404.
  - `GET /api/company/settings`, `PUT /api/company/settings` (partial)
  - `GET /api/company/months/:month`: stored values or the defaults, the revenues, the computed values, the suggestion, the Fator R, the initial-period flag and `generatedAt`
  - `PUT /api/company/months/:month` (the values), `PATCH /api/company/months/:month` (the confirmed flags)
  - `POST /api/company/months/:month/revenues`, `PUT` and `DELETE /api/company/revenues/:id`
  - `POST /api/company/months/:month/generate`: 201 `{ transactions }`; 409 when already generated; 400 when the month is before the first competência
- **Domain.** `packages/domain/src/company/`: pure functions for the computations above, the first business day, the suggestion and the Fator R, with unit tests.
- Toasts: "Empresa ativada." / "Empresa desativada." / "Configurações da empresa salvas." / "Faturamento adicionado." / "Faturamento atualizado." / "Faturamento removido." / "Valores da competência salvos." / "Lançamentos gerados."
- Out of scope: a company ledger with categories, company recurrence, Simples tax tables, an IRRF calculation, reopening or regenerating a competência, a reserve, fiscal warnings, a company dashboard or a yearly table.
- Copy, pt-BR:
  - nav "Empresa"; h1 "Empresa"; settings heading "Empresa"; switch "Ativar área da empresa"
  - settings labels "Primeira competência", "Salário mínimo", "Meses iniciais", "Alíquota efetiva do DAS", "Honorários contábeis", "Categoria do pró-labore", "Categoria dos dividendos"
  - settings note "As regras da empresa supõem reais (BRL). Os valores só seguem a moeda da instância na exibição."
  - headings "Faturamento", "Valores da competência", "Resultado", "Custos da empresa"; button "Adicionar faturamento"; entry field "Descrição (opcional)"
  - labels "Alíquota do DAS", "Honorários contábeis", "Pró-labore bruto", "IRRF", "Data de recebimento"
  - results "Faturamento", "DAS", "INSS", "Pró-labore líquido", "Dividendos", "valor a cobrir", "Total para a conta pessoal"
  - "Fator R atual", "—", "Meta de 28%: atingida" / "Meta de 28%: abaixo"
  - hints "Salário mínimo — meses iniciais", "Mínimo para manter o Fator R em 28%"
  - toggle "confirmado" on DAS, INSS, IRRF and "Honorários contábeis"
  - button "Gerar lançamentos"; after it "Lançamentos gerados em {data}"
  - generated descriptions "Pró-labore {Mês} {Ano}", "Dividendos {Mês} {Ano}"
  - 409 "Os lançamentos deste mês já foram gerados."
  - 400 "A competência é anterior à primeira competência."
  - 404 "Área da empresa desativada."
  - 400 "A primeira competência não pode mudar depois de registrar uma competência."
  - 400 "Não há valores para gerar."
  - 400 "O IRRF não pode passar do pró-labore menos o INSS."
- Copy, en:
  - nav "Company"; h1 "Company"; settings heading "Company"; switch "Turn on the company area"
  - settings labels "First month", "Minimum wage", "Initial months", "Effective DAS rate", "Accounting fee", "Pro-labore category", "Dividends category"
  - "The company rules assume reais (BRL). Amounts only follow the instance currency for display."
  - headings "Revenue", "Month values", "Result", "Company costs"; button "Add revenue"; "Description (optional)"
  - labels "DAS rate", "Accounting fee", "Gross pro-labore", "Income tax withheld (IRRF)", "Receipt date"
  - results "Revenue", "DAS", "INSS", "Net pro-labore", "Dividends", "amount to cover", "Total to the personal account"
  - "Current Fator R", "—", "28% target: met" / "28% target: below"
  - "Minimum wage — initial months", "Minimum to keep the Fator R at 28%"
  - toggle "confirmed"
  - "Generate entries"; "Entries generated on {date}"
  - "Pro-labore {Month} {Year}", "Dividends {Month} {Year}"
  - "This month's entries were already generated."
  - "The month is before the first month."
  - "The first month cannot change after a month has been recorded."
  - "There is nothing to generate."
  - "The IRRF cannot be more than the pro-labore minus the INSS."
  - "Company area is turned off."
  - validation: "Enter a value greater than zero.", "Enter a valid amount.", "Enter a rate between 0% and 100%.", "The description must have at most 200 characters.", "Choose the first month.", "Choose an income category."
  - toasts: "Company turned on.", "Company turned off.", "Company settings saved.", "Revenue added.", "Revenue updated.", "Revenue removed.", "Month values saved.", "Entries generated."

## Phase 11 — in progress (wave 1)

### US-16 Empresa v2 (CNPJ): livro-caixa da empresa — ✅ Done (Phase 11, PRs #67, #68, #69, #70, #72, #74)
As someone who runs a company (Simples Nacional) next to the household, I want a cash book of the company account, with the taxes and costs on their due dates, so I know what is owed, what the account holds and what is free to move to the personal account, while the personal ledger receives the pró-labore and the dividends by itself.

This story replaces US-15 (see the note on its heading). It follows the approved plan in [Phase 11](status.md#phase-11--empresa-v2-company-cash-book-us-16). The prototype has no company area, so the rules and copy below are new. US-03 to US-13 do not change, except that the personal ledger gains the pending receitas this story creates. Visão geral, Resumo mensal and the acerto still ignore the company, apart from those receitas.

Context: revenue belongs to the company, and the personal ledger receives only the net pró-labore and the dividends. The **competência** is the month the invoice (nota) is issued, which is the Simples Nacional PA. It is not the service month, as it was in US-15.

#### Rules

- **Opt-in (US-11).** The "Empresa" section of Configurações and its switch "Ativar área da empresa" stay as in US-15. While the company is off, the nav item "Empresa" and every `/empresa` route are hidden (they redirect to Visão geral), every company endpoint except `GET` and `PUT /api/company/settings` is 404 "Área da empresa desativada.", and the sync does not run. Turning it off keeps all data. One company per instance. The settings section saves only its own fields, as in US-15.
- **Settings.** The US-15 fields stay (first competência, minimum wage, initial months, DAS rate, accounting fee, the two receita categories, the BRL note, the first-competência lock and the category protection). New fields, all in the same section:
  - "Saldo inicial da conta PJ" (cents, may be negative, default 0) and "Data do saldo inicial" (`YYYY-MM-DD` or null). Null means the first day of the first competência, derived on each read, so it follows the first competência if that changes. Entries dated before the opening date are counted in no balance and in no reserved amount. A manual entry (faturamento by its receipt date, aporte, despesa) dated before it is rejected: 400 "A data é anterior ao saldo inicial.". Changing the opening date later is allowed, and the entries that then fall before it show the mark "Fora do saldo" in Lançamentos.
  - "Dia do pagamento do pró-labore": integer 1–31, default 5. Day of month M+1 on which the net pró-labore of competência M is paid.
  - "Dia de vencimento dos honorários": integer 1–31, default 10. Day of month M+1.
  - "Dias até os dividendos": integer 0–31, default 2.
  - A day past the end of a month is clamped to the last day of that month before the business-day rule applies.
  - The "Alíquota efetiva do DAS" and "Honorários contábeis" fields are the defaults for new competências, as before.
  - Company expense categories (see below).
- **Entry kinds.**
  - Incoming: `faturamento` (an invoice) and `aporte` (money the owner puts in).
  - Outgoing, manual: `despesa`, with a company category.
  - Outgoing, derived (computed by the app): `das`, `inss`, `irrf`, `honorarios`, `pro_labore` (the net payment) and `dividendos`.
  - The persisted values are exactly these pt-BR strings. Every entry has a date, a value above zero (in cents), a description, a competência `month` and `confirmed` (received or paid; unconfirmed is "previsto").
  - The `month` of a faturamento is the month of its issue date. The `month` of a derived entry is its competência. The `month` of a despesa or aporte is the month of its date.
- **Faturamento.** It has an **issue date** (`issueDate`, sets the competência) and a **receipt date** (`date`, by default the issue date, and it follows the issue date in the form until edited). The description is optional, up to 200 characters. A faturamento cannot have a competência before the first one: 400 "A competência é anterior à primeira competência."
- **Competências exist** for every month from the first competência up to the later of today's month and the month of the last invoice, whether or not they have revenue. A competência holds: DAS rate, accounting fee, gross pró-labore, `pro_labore_confirmed` and IRRF. A new one takes the DAS rate and the accounting fee from the settings and the gross pró-labore from the suggestion.
- **Computed (domain, integer cents, half-up rounding):**
  - month revenue = the sum of the faturamento entries of the competência
  - DAS of the competência = round(month revenue × DAS rate), one entry
  - INSS = 11% of the gross pró-labore (no ceiling)
  - net pró-labore = gross pró-labore − INSS − IRRF
  - fixed costs of a competência = its gross pró-labore + its accounting fee
  - A derived entry whose value would be 0 is not created (and a pending one is removed).
- **Pró-labore.** The gross pró-labore of a competência follows the **suggestion** until "Confirmar pró-labore" freezes it (the accountant issued the payslip). The user may type another value before confirming. The value shown is what gets frozen.
  - Suggestion: the minimum wage when the competência is within the initial months (the first N competências counted from the first); otherwise `max(minimum wage, ceil((28 × revenue(M−11..M) − 100 × proLabore(M−11..M−1)) / 100))`, with integer cents and no float math. The 28 is the named constant `FATOR_R_TARGET_PERCENT`. Months before the first competência count as 0.
  - The suggestion of M reads the stored gross pró-labore of earlier competências, so the sync recomputes them in date order.
  - After confirmation, the gross pró-labore can still be corrected with `PUT` (it stays confirmed). There is no way to unconfirm.
- **Fator R.** The target is the constant 28%. Percentages are shown with one decimal (`41,8%`), and "—" when there is no revenue.
  - "Fator R do mês" (the legal one) = Σ gross pró-labore(M−12..M−1) ÷ Σ revenue(M−12..M−1), counting only months from the first competência on (so in the start of activity the window is shorter; the ratio of sums equals the ratio of averages). It is "—" when that revenue sum is 0.
  - "Projeção para {Mês}" (the Fator R of M+1) = Σ gross pró-labore(M−11..M) ÷ Σ revenue(M−11..M), with the same rule and the same "—".
  - "Meta de 28%: atingida" / "abaixo" follows the Fator R do mês. When that is "—", the target line shows the projection's status instead, labeled as a projection ("Meta de 28% (projeção): atingida" / "abaixo"). When both are "—", there is no target line.
  - The 28% is a constant (`FATOR_R_TARGET_PERCENT`), not a setting, so it is written into the copy on purpose; the copy changes only together with the constant.
- **Due dates.** Business days are Monday to Friday. Holidays are ignored.
  - Pró-labore (net payment): the configured day of M+1, moved to the **next** business day when it falls on a weekend.
  - Honorários: the configured day of M+1, moved to the **next** business day.
  - INSS and IRRF: day 20 of M+1, moved to the **previous** business day (DCTFWeb).
  - DAS: day 20 of M+1. The weekend rule is an open point (see the end of the story). Until the accountant confirms it, the code holds a single named constant, `DAS_WEEKEND_RULE = 'previous'`.
  - Dividends: one per invoice, on the receipt date + the configured days, moved to the **next** business day.
- **Same-date order**, used everywhere an order matters (the cash timeline, the projected balance and its negative flag, and the order of invoices for DAS shares and cost charging): by date, then incoming before outgoing, then `created_at`, then id. The example's 04/01/2027 relies on it: the January invoice is counted before the December pró-labore of the same day, so the balance does not dip below zero.
- **Dividends (cash basis).** For the invoices of a competência, in the same-date order above (receipt date first):
  - DAS share of invoice i = `das(cum_i) − das(cum_{i−1})`, where `cum_i` is the revenue of the invoices up to i and `das(x)` is round(x × rate). The shares add up to the DAS of the competência.
  - Fixed costs of a competência C are charged to the invoices received (by receipt date) from the first day of C+1 on, oldest competência first, in the order above. An invoice is charged at most `invoice − its DAS share`. What an invoice does not cover stays outstanding and moves to the next invoice.
  - Dividend of invoice i = `max(0, invoice_i − DAS share_i − fixed costs charged to it)`. A dividend of 0 is not created.
  - Fixed costs still outstanding after the last invoice are shown as "a cobrir pela próxima nota".
- **Derived entries and the sync.**
  - **Complementary DAS.** When the DAS entry of a competência is confirmed and the plan later computes a higher DAS (an invoice was added or changed), the sync creates one pending derived entry, flagged `complement`, "DAS complementar {Mês} {Ano}", for the difference (planned DAS − the confirmed DAS entry). It is due on the original DAS date (when that is past it shows "Atrasado"), and it is recomputed while pending like any derived entry; it is removed when the difference disappears. A lower computed DAS than the confirmed one only shows "Valor calculado: {valor}" (no refund entry). The complement follows the same lifecycle as any derived entry: adjusted (out of sync until "Recalcular"), dismissed (pending only, back on "Recalcular") and confirmed (fixed; a further difference only shows the computed amount). The index allows one complement row per competência in any state, and "Recalcular" updates that row rather than creating another. This applies to the DAS alone, because the other derived amounts depend on the pró-labore, which is confirmed by then. The complement counts in "A pagar no mês" and in `reserved` (as a `das` entry).
  - A derived entry is identified by `(month, kind, complement)` for `das`, `inss`, `irrf`, `honorarios` and `pro_labore`, and by `(kind = dividendos, revenue_id)` alone for a dividend. There is at most one per key. A dividend's `month` is its invoice's competência and moves with it while the dividend is pending.
  - While **pending** and not adjusted, it is recomputed (value, date, description) by the sync. A **confirmed** or **adjusted** derived entry is never changed, whatever happens to its source invoice (edited, moved to another month, unconfirmed or deleted): it shows "Valor calculado: {valor}" when the plan differs, or "Nota excluída" (orphaned) when the invoice is gone.
  - Editing a derived entry by hand (date, value or description) marks it **adjusted** and takes it out of the sync until "Recalcular".
  - Deleting a derived entry marks it **dismissed** (the row stays, hidden from the lists; a confirmed derived entry cannot be deleted: unconfirm it first, so `dismissed` only ever applies to pending ones) and it is not created again until "Recalcular".
  - "Recalcular" on a competência clears `adjusted` and `dismissed` on its pending derived entries and syncs them. It does not touch confirmed entries or the pró-labore confirmation.
  - Deleting a faturamento removes its pending dividend and its dismissed one, and all recomputation follows. An adjusted or confirmed dividend stays, orphaned. It keeps its `revenue_id`, which is never reused.
  - The sync runs, in one transaction with the write, after every company write. Its scope is the union of the old and the new competência of the changed entry (an invoice moved to another month touches both), plus every later competência from the earliest of them; a competência-values write starts at that competência; a settings change re-runs from the first competência. Only competências with pending entries not adjusted by hand change, and later competências are included even with a confirmed pró-labore, since later dividends depend on carried fixed costs.
  - `POST /api/company/sync { today }` runs when the company area opens, creates the competências, and is idempotent. "Today" comes from the client.
- **Personal receitas.** Each `pro_labore` and `dividendos` entry is linked to one personal receita: pending, same date and value, in the category chosen in Configurações, never split and never recurring.
  - Descriptions: "Pró-labore {Mês} {Ano}" and "Dividendos {Mês} {Ano}", with the month and year of the **competência**, in the instance language at creation. Two invoices of the same competência give two dividends with the same description. The description is user data afterwards.
  - The sync updates the receita (date and value) only while it is pending and still equal to the last values the sync wrote (`personal_synced_cents`, `personal_synced_date`), so an edit in Lançamentos is kept. A receita that was edited or confirmed is left alone.
  - When a derived entry is dismissed or removed, its receita is deleted if it is still pending and unchanged; otherwise it stays and the link is cleared.
  - Deleting the receita in Lançamentos clears the link (`ON DELETE SET NULL`). The entry then shows "Sem receita na PF" and the button "Recriar na PF".
  - Confirming the company entry confirms its receita, and unconfirming returns it to pending only when `personal_confirmed_by_sync` is 1 (set when confirming the company entry confirmed the receita) and the receita still equals `personal_synced_cents` / `personal_synced_date`; the flag is then reset to 0. Otherwise the receita is left as it is. Confirming the receita does not touch the company entry.
- **Balance.** Dismissed entries count in no balance, timeline or `reserved`.
  - Current balance = opening balance + the confirmed entries dated on or after the opening date (incoming add, outgoing subtract).
  - Cash timeline = every entry (confirmed or pending) from the opening date, in the same-date order, with the running balance after each. The **projected balance** of a row is that running balance. A row below zero is flagged, and so is the month.
  - "A pagar no mês" = the pending outgoing `das`, `inss`, `irrf`, `honorarios` and `despesa` entries dated in the **viewed** month. Pró-labore and dividends are transfers to the personal account and are not in it. Overdue entries from earlier months are not in it either (they show in "Próximos vencimentos").
  - **Reserved** re-runs the same allocation (DAS shares and fixed-cost charging, in the same order) over the confirmed (received) invoices only, so it reflects the cash in hand, while the planned dividends keep using all invoices. Formally, reserved = Σ over competências C of `max(0, charged_C − paid_C)`, where:
    - `charged_C` = the DAS shares of the received invoices of C (confirmed faturamento) + the fixed costs of C covered so far by invoices received;
    - `paid_C` = the confirmed `das` of C + the confirmed `pro_labore`, `inss`, `irrf` and `honorarios` of C (net pró-labore + INSS + IRRF + honorários = gross pró-labore + honorários).
    - Entries dated before the opening date are in neither term.
    - Partial coverage: with the same settings, an invoice of 1.500,00 received on 01/12 has a DAS share of 90,00 and can cover at most 1.410,00 of the 1.780,00 of November's fixed costs. So `charged_Dec` = 90,00, `charged_Nov` = 1.410,00, its dividend is 0, and 370,00 of November stays outstanding ("a cobrir pela próxima nota"). With nothing paid, reserved = 1.500,00.
  - **Free to transfer** = current balance − reserved. Dividends are not reserved: they are what is free. The outstanding fixed costs no received invoice has covered are shown apart, as "a cobrir pela próxima nota", and are not subtracted.
- **Company expense categories** (`company_categories`): name and color from the same palette as the personal ones. Seeded when the company is first enabled, if none exist: "Tarifas bancárias", "Software", "Certificado digital", "Outros". Same rules as US-11: a duplicate name (case-insensitive) is 409, a category used by any entry cannot be deleted.
- **Disabled and data.** Turning the company off keeps everything and stops the sync. Turning it on runs the sync when the area opens.
- **Edge cases.**
  - An aporte or a despesa may be dated before the first competência (it is cash) only when an earlier opening date is set; with the default (null) opening date it is rejected like any entry before the opening date. A faturamento is always rejected before the first competência.
  - `GET /api/company/months/:month` for a month not created yet returns the computed defaults with `saved: false`.
  - A settings change (minimum wage, initial months, rate and fee defaults, the days, the categories) re-runs the sync on every competência with pending non-adjusted entries. Personal receitas already written follow the rule above (updated only while pending and unchanged).
  - `GET /api/company/overview`, `GET /api/company/entries` and `GET /api/company/months/:month` return 400 "Escolha a primeira competência." while the first competência is unset, like the sync.
- **Validation.** Typed amounts: "Informe um valor maior que zero." for entry values, "Informe um valor válido." for rate, pró-labore, IRRF and accounting (0 is accepted, a negative or malformed amount is not). The IRRF cannot be more than the gross pró-labore minus the INSS. A rate outside 0–100% is "Informe uma alíquota entre 0% e 100%.". The description over 200 characters is "A descrição deve ter no máximo 200 caracteres.". Errors use `{ error: { code, message } }`, with the messages in the instance language.
- **Out of scope:** Simples tax tables, an IRRF calculation, holidays, the INSS ceiling, a reserve target, a CSV export for the accountant, reopening a confirmed pró-labore, a company recurrence, and a variable Fator R target.

#### Screens

- **Navigation.** The nav item "Empresa" (after "Patrimônio") opens `/empresa`. The page has the h1 "Empresa" and a tab strip (aria "Seções da empresa") with three tabs, each its own route: "Visão geral" `/empresa`, "Lançamentos" `/empresa/lancamentos` and "Competência" `/empresa/competencia`. State lives in the URL, as in Lançamentos (`mes` with `YYYY-MM`, and for Lançamentos also `modo`, `tipo`, `status`, `busca`, `ordem`, `direcao`, `pagina`, `itens`); defaults are left out. On 375px the tab strip scrolls horizontally, tiles stack in one column, and tables scroll horizontally in their card or become stacked rows, as in the existing screens. The area opens by calling `POST /api/company/sync`.
- **Visão geral** (`/empresa`), built on US-09. Month navigation as in US-03 (bounded below by the first competência).
  - Tiles: "Saldo da conta PJ" (current balance; sub-line "Projetado no fim do mês: {valor}", red when negative), "A pagar no mês" (sub-line "{n} vencimentos previstos", singular "1 vencimento previsto", "Nenhum vencimento previsto"), "Livre para transferir" (sub-line "Já descontados os custos das notas recebidas", and when there are outstanding fixed costs, "A cobrir pela próxima nota: {valor}"), "Fator R" (the Fator R do mês, sub-line "Projeção para {Mês}: {valor} · Meta de 28%: atingida" or "abaixo", or "Projeção para {Mês}: {valor} · Meta de 28% (projeção): atingida" / "abaixo" when the month's Fator R is "—").
  - "Próximos vencimentos" is relative to today (the client's date), not to the viewed month: every pending outgoing entry dated up to the end of the viewed month, pró-labore and dividends included, overdue ones first ("Atrasado"), then by date. It shows up to 5, with the US-09 relative label ("Atrasado", "Hoje", "Amanhã", "Em N dias", amber within 3 days), the date, the description, the value and the button "Confirmar" (toast "“{descrição}” confirmado"). "Ver mais {n} previstos" opens Lançamentos filtered to Previstos. Empty: "Nenhum vencimento pendente.".
  - "Fluxo de caixa do mês": a table of the month's entries with "Data", "Lançamento", "Valor" (signed, green/red) and "Saldo previsto". Rows with a negative balance are red with the label "Saldo negativo". Above the table, when any row is negative, the banner "O saldo da conta fica negativo em {dd/mm}. Registre um aporte ou ajuste os dias de pagamento.". Empty: "Nada previsto em {Mês}.".
  - Chart "Entradas e saídas · últimos 12 meses", over the 12 months ending at the viewed month, by entry date, confirmed and pending together (the pending part in the lighter shade of US-09): paired bars "Faturamento" (green) and "Impostos e custos" (orange), with "Enviado para a PF" (blue, pró-labore and dividends) stacked on the second bar, as US-09 does for the acerto. Tooltip with the three values; "Sem lançamentos" for an empty month. Legend and hint below.
- **Lançamentos** (`/empresa/lancamentos`), built on US-03, US-04 and US-05.
  - Header: the segmented control "Por mês | Todos" (aria "Modo de exibição"), month navigation (in "Por mês" mode), and the primary button "Novo lançamento".
  - Month mode lists the entries **dated** in the month (the cash view); "Todos" lists everything, sorted by date descending. Dismissed derived entries are not listed.
  - Filters: a "Tipo" select ("Todos", "Faturamento", "Aporte", "Despesa", "DAS", "INSS", "IRRF", "Honorários contábeis", "Pró-labore", "Dividendos"), the status segment "Todos | Confirmados | Previstos" (aria "Filtrar por status"), and the search input (label "Buscar lançamentos da empresa", placeholder "Buscar descrição") matching the description, ignoring case and accents.
  - Table columns: "Data" (mono `dd/mm`, weekday below), "Descrição" (with the marks below), "Tipo" (pill), "Competência" (`mm/aaaa`), "Status" (toggle pill: "Confirmado" / "Previsto", as US-03), "Valor" (right-aligned, `+`/`−`, green/red), "Ações" (icon buttons "Editar {descrição}" and "Excluir {descrição}"). A faturamento shows "Emitida em {dd/mm}" under its date when the issue date differs from the receipt date.
  - Marks under the description of a derived entry: "Ajustado" (it left the sync), "Valor calculado: {valor}" (confirmed or adjusted, and the plan differs), "Nota excluída" (orphaned dividend), "Sem receita na PF" with the button "Recriar na PF" (pró-labore and dividends whose receita was deleted), and "Fora do saldo" on any entry dated before the opening date.
  - Deleting: the trash opens the inline confirmation of US-03 ("Excluir “{descrição}”? Esta ação não pode ser desfeita.", "Cancelar", "Excluir"), toast "Lançamento excluído.". For a derived entry the text is "Remover “{descrição}”? Ele só volta com “Recalcular”." and the button "Remover". Deleting a faturamento also removes its pending dividend.
  - Sort (Data, Descrição, Valor), footer band ("{shown} de {total} lançamentos", "Entradas {x}", "Saídas {y}" for the filtered rows), and the pager of US-04 behave as there. Any filter change resets to page 1.
  - **Sheet** "Novo lançamento" / "Editar lançamento" (480px, aria "Fechar"), as US-05. Fields: "Tipo" (grid "Faturamento / Despesa / Aporte"); for faturamento "Data de emissão" and "Data de recebimento" and the note "A data de emissão define a competência: {Mês AAAA}."; for the others "Data"; "Valor (R$)"; "Descrição" (optional for faturamento and aporte, required for despesa); "Categoria" chips for despesa, with the link "Gerenciar categorias"; the checkbox "Confirmado" with the description "Marque quando o valor já tiver saído ou entrado. Desmarcado, fica como previsto.". Editing a derived entry shows only "Data", "Valor" and "Descrição", with the note "Editar à mão tira este lançamento do cálculo automático. Use “Recalcular” na competência para voltar." (and, when confirmed, "Este lançamento está confirmado: o cálculo não o altera mais.").
  - Validation, in order: "Informe a data." (the issue date for faturamento: "Informe a data de emissão."), "Informe a descrição." (despesa), "Informe um valor maior que zero.", "Escolha uma categoria." (despesa).
  - Defaults: type faturamento, the dates today when today falls in the viewed month (otherwise the first day), unchecked.
- **Competência** (`/empresa/competencia`). Month navigation bounded by the first and the last competência.
  - "Faturamento": the invoices issued in the month (description or "Faturamento", "Emitida em {dd/mm} · Recebida em {dd/mm}", value, status, edit and delete), the button "Adicionar faturamento" (opens the sheet as faturamento, with the issue date in this month), and the total. Empty: "Nenhum faturamento emitido em {Mês}.".
  - "Valores da competência": "Alíquota do DAS", "Honorários contábeis", "Pró-labore bruto" (with the suggestion hint, "Salário mínimo — meses iniciais" or "Mínimo para manter o Fator R em 28%" or "Salário mínimo — o Fator R se mantém sem mais", and the suggested value), "IRRF"; the buttons "Salvar valores" and "Confirmar pró-labore". "Salvar valores" saves only the DAS rate and honorários before confirmation, and never touches the pró-labore field. The IRRF belongs to the payslip: it is 0 and its field is disabled until the pró-labore is confirmed (it is then typed and saved by "Salvar valores"; the check against the pró-labore minus the INSS applies on confirm and on every save). Unconfirming is not offered, so the IRRF never resets. Under the field, the hint "O valor só é fixado ao confirmar o pró-labore.". Before confirmation "Pró-labore bruto" is prefilled with the suggestion and editable, and its value is sent only by "Confirmar pró-labore". Once confirmed, that button becomes the badge "Pró-labore confirmado" and the hint "Valor fixo, como na folha do contador.", and "Salvar valores" then also saves the pró-labore field (`proLaboreCents`) and the IRRF.
  - "Resultado": "Faturamento", "DAS", "Custos fixos cobertos" (the fixed costs charged to this competência's invoices), "Dividendos" (sum of its invoices' dividends; under it the note "O app não verifica a isenção de IR sobre os dividendos. Confirme com o contador."), "INSS", "Pró-labore líquido", "Total para a conta pessoal" (net pró-labore + dividends), and, when this competência's fixed costs are not fully charged yet, "A cobrir pela próxima nota".
  - "Fator R": "Fator R do mês", "Projeção para {Mês}" and the target line ("Meta de 28%: atingida" / "abaixo", or the projection variants when the month's Fator R is "—"), with the hint "Pró-labore ÷ faturamento dos 12 meses anteriores. No início da atividade, só os meses desde a primeira competência.".
  - "Lançamentos da competência": the derived entries (`das`, `inss`, `irrf`, `honorarios`, `pro_labore`, `dividendos`) with "Lançamento", "Vencimento", "Valor" and a status: "Previsto", "Confirmado", "Ajustado", "Removido" (dismissed, struck through), "Valor calculado: {valor}", "Nota excluída". The button "Recalcular", with the hint "Refaz os lançamentos previstos desta competência a partir das notas e dos valores acima, desfazendo ajustes e remoções.".
- **Configurações › Empresa.** The US-15 fields, plus the new ones listed in the rules, plus the heading "Categorias de despesa da empresa" with the controls and copy of US-11 (add, inline edit, delete, search past 8), applied to the company categories.

#### Data (migration `008_company_ledger`)

- `company_settings` gains `opening_balance_cents` (INTEGER NOT NULL DEFAULT 0), `opening_balance_date` (TEXT NULL), `pro_labore_day` (INTEGER NOT NULL DEFAULT 5), `accounting_day` (INTEGER NOT NULL DEFAULT 10) and `dividends_delay_days` (INTEGER NOT NULL DEFAULT 2). The existing US-15 columns and the single row (`id = 1`) stay.
- `company_months` is dropped and recreated as `(month TEXT PRIMARY KEY, das_rate_bps, accounting_cents, pro_labore_cents, pro_labore_confirmed, irrf_cents)`.
- `company_revenues` is dropped. The US-15 month and revenue data are lost; the settings are kept.
- `company_entries(id TEXT PRIMARY KEY, kind TEXT, month TEXT, date TEXT, issue_date TEXT NULL, value_cents INTEGER CHECK (value_cents > 0), description TEXT, category_id TEXT NULL REFERENCES company_categories, confirmed, derived, revenue_id TEXT NULL, adjusted, dismissed, personal_transaction_id TEXT NULL REFERENCES transactions ON DELETE SET NULL, personal_synced_cents INTEGER NULL, personal_synced_date TEXT NULL, personal_confirmed_by_sync INTEGER NOT NULL DEFAULT 0, created_at)`.
  - Ids are TEXT UUIDs (`randomUUID`), like the existing tables, never integers.
  - A `kind` CHECK lists the nine kinds.
  - Two partial unique indexes: `(month, kind, complement) WHERE derived = 1 AND kind <> 'dividendos'` (`complement` is an INTEGER NOT NULL DEFAULT 0 column, 1 only on a complementary DAS) and `(revenue_id) WHERE derived = 1 AND kind = 'dividendos'`. (The plan's single `(month, kind, COALESCE(revenue_id, ''))` index would pin a dividend to its month, but a dividend follows its invoice.)
  - `revenue_id` has no FK: an orphaned dividend keeps it, so its key stays unique and an id is never reused.
  - Plain indexes on `month`, `date` and `kind`.
- `company_categories(id TEXT PRIMARY KEY, name TEXT, color TEXT)`.

#### API

Every endpoint is behind the session. While the company is off, everything except `GET` and `PUT /api/company/settings` is 404 "Área da empresa desativada.". Money is integer cents, dates are `YYYY-MM-DD`, months are `YYYY-MM`. An unknown id is the generic not-found message (404). "Month before the first" is 400 "A competência é anterior à primeira competência.". Field errors are 400 `validation_error` with the messages above.

| Method & path | Request | Response and errors |
|---|---|---|
| `GET /api/company/settings` | — | 200 `{ enabled, firstMonth, minimumWageCents, initialMonths, dasRateBps, accountingCents, proLaboreCategoryId, dividendsCategoryId, openingBalanceCents, openingBalanceDate, proLaboreDay, accountingDay, dividendsDelayDays }`; defaults until the first save. Not behind the enabled check. |
| `PUT /api/company/settings` | Any of those fields (partial); the rest keep their value. `proLaboreDay`, `accountingDay` integer 1–31, `dividendsDelayDays` integer 0–31, `openingBalanceDate` a valid date or `null` | 200 with the settings; runs the sync when enabled. 400: "Informe um dia entre 1 e 31.", "Informe um número de dias entre 0 e 31.", "Informe uma data válida.", the US-15 errors (first competência required and locked, category missing or not a receita, rate range). The first enable seeds the categories and fills a null receita category as in US-15. Not behind the enabled check. |
| `POST /api/company/sync` | `{ today }` | 200 `{ createdMonths: ["YYYY-MM", …] }`; idempotent. 400 "Escolha a primeira competência." when none is set. |
| `GET /api/company/overview?month=&today=` | — | 200 `{ month, balanceCents, projectedEndCents, dueInMonthCents, dueInMonthCount, freeToTransferCents, uncoveredFixedCostsCents, fatorR: { monthBps, projectedBps, met }, upcoming: { items: [{ id, kind, description, date, valueCents }], moreCount }, timeline: [{ id, date, kind, description, signedCents, balanceCents, confirmed, belowZero }], negativeFrom, series: [12 × { month, revenueCents, taxesAndCostsCents, sentToPersonalCents }] }`. `bps` values are `null` when there is no revenue; `negativeFrom` is the first date below zero in the month or `null`. Relative due labels come from the client. |
| `GET /api/company/entries` | Query `month` (`YYYY-MM` or `all`), `kind` (`all` or a kind), `status` (`all`, `confirmed`, `pending`), `q`, `sort` (`date`, `description`, `value`), `dir`, `page`, `pageSize` (25, 50, 100) | 200 `{ items, page, totalPages, start, end, total, totals: { inCents, outCents } }`. Item: `{ id, kind, direction, month, date, issueDate, valueCents, description, categoryId, confirmed, derived, adjusted, plannedValueCents, orphaned, personal }`; `plannedValueCents` is `null` unless a confirmed or adjusted derived entry differs from the plan; `personal` is `null`, `"linked"` or `"missing"`. The month filter uses `date`. Dismissed entries are excluded. |
| `POST /api/company/entries` | `{ kind: "faturamento" \| "despesa" \| "aporte", date, issueDate (faturamento only, required), valueCents, description, categoryId (despesa only, required), confirmed }` | 201 `{ entry }`; runs the sync. 400 "Informe a data.", "Informe a data de emissão." (faturamento), "Informe a descrição." (despesa), "Informe um valor maior que zero.", "Informe um valor válido." (malformed amount), "Escolha uma categoria." (despesa), "A descrição deve ter no máximo 200 caracteres.", "A competência é anterior à primeira competência." (faturamento only), "A data é anterior ao saldo inicial.". |
| `PUT /api/company/entries/:id` | Same body (full replace; the kind cannot change). For a derived entry only `{ date, valueCents, description }` | 200 `{ entry }`; a pending derived entry becomes adjusted. 400 as `POST`, and for a derived entry "Este lançamento é calculado: só data, valor e descrição podem mudar.". |
| `DELETE /api/company/entries/:id` | — | 204. A pending derived entry is dismissed, not removed. A faturamento removes its pending dividend. 400 "Desmarque a confirmação antes de excluir." for a confirmed derived entry. |
| `PATCH /api/company/entries/:id/confirmed` | `{ confirmed: boolean }` | 200 `{ entry }`; confirms (or returns to pending) the linked receita. |
| `POST /api/company/entries/:id/personal` | — | 201 `{ entry }` ("Recriar na PF"). 400 "Só pró-labore e dividendos têm receita na pessoa física.", 409 "A receita na PF já existe.". |
| `GET /api/company/months/:month` | — | 200 `{ month, firstMonth, lastMonth, saved, values: { dasRateBps, accountingCents, proLaboreCents, proLaboreConfirmed, irrfCents }, revenues, computed: { revenueCents, dasCents, inssCents, netProLaboreCents, coveredFixedCostsCents, dividendsCents, toPersonalCents, uncoveredFixedCostsCents }, suggestion: { proLaboreCents, reason: "initial" \| "factor" \| "minimum" }, fatorR: { monthBps, projectedBps, met }, entries }`. `entries` are the derived ones of the competência, dismissed included. After the last competência: the defaults with `saved: false`. 400 for a month before the first. |
| `PUT /api/company/months/:month` | `{ dasRateBps?, accountingCents?, irrfCents?, proLaboreCents? }` (`irrfCents` and `proLaboreCents` only once confirmed) | 200 as `GET`; runs the sync. 400 "O IRRF não pode passar do pró-labore menos o INSS.", "Informe uma alíquota entre 0% e 100%.", "Informe um valor válido.", "Confirme o pró-labore para fixar o valor.", "Confirme o pró-labore para informar o IRRF." (`irrfCents` before confirmation). |
| `POST /api/company/months/:month/confirm-pro-labore` | `{ proLaboreCents? }` (default: the value shown) | 200 as `GET`. 400 "Informe um valor válido." (bad `proLaboreCents`), 409 "O pró-labore desta competência já foi confirmado.". |
| `POST /api/company/months/:month/recalculate` | — | 200 as `GET`. |
| `GET /api/company/categories` | — | 200 `{ categories, usage }` (`usage` maps an id to its number of entries). |
| `POST /api/company/categories` | `{ name, color }` | 201 `{ category }`. 400 "Dê um nome para a categoria.", 409 "Já existe uma categoria com esse nome.". |
| `PATCH /api/company/categories/:id` | `{ name, color }` | 200 `{ category }`; same errors. |
| `DELETE /api/company/categories/:id` | — | 204. 409 "{nome} está em uso e não pode ser excluída". |

Removed from US-15: `POST /api/company/months/:month/generate`, `PATCH /api/company/months/:month`, the revenue endpoints (`/api/company/revenues/:id`, `POST …/revenues`; invoices are `faturamento` entries now).

#### Acceptance example

Settings: minimum wage 1.621,00; DAS 6,00%; honorários 159,00; initial months 2; pró-labore day 3; honorários day 10; dividends +2 days; opening balance 0; first competência 2026-11. Invoices of 7.753,20, issued and received on 01/12/2026, 04/01/2027 and 01/02/2027.

- Competências: November has no revenue (DAS 0, no dividends). Pró-labore suggestions: Nov and Dec 1.621,00 (initial months); Jan 1.621,00 (the formula gives 1.099,80, below the minimum); Feb 1.649,69. In March, with a fourth invoice of 7.753,20 issued on 01/03/2027, it is 2.170,90; without it the formula gives 0,00 and the minimum, 1.621,00, applies.
- Values: INSS 178,31; net pró-labore 1.442,69; DAS of December 465,19 (7.753,20 × 6%, rounded).
- Dividends of December, January and February: 5.508,01 each (7.753,20 − 465,19 − 1.780,00, the fixed costs of the previous competência).
- Due dates: November pró-labore 03/12/2026 (net); November honorários 10/12; November INSS 18/12 (20/12 is a Sunday, so the previous business day); December dividend 03/12 (receipt + 2 days); December pró-labore 04/01/2027 (03/01 is a Sunday); December honorários 11/01 (10/01 is a Sunday); December DAS and INSS 20/01/2027.
- Balance: the projected balance returns to 465,19 after each cycle (after the 20/12 INSS, and again after the 20/01 payments).
- On 01/12 before any transfer, free to transfer is 5.508,01. On 04/12, with the net pró-labore and the dividend (1.442,69 and 5.508,01) confirmed on 03/12, the balance is 802,50 and the free amount is 0,00, with "a cobrir pela próxima nota" 1.780,00 (the December fixed costs, 1.621,00 + 159,00).
- Deleting the January invoice makes February's dividend 3.728,01 (7.753,20 − 465,19 − the December and January fixed costs, 3.560,00).

#### Open points

- **DAS weekend rule.** Previous or next business day. To confirm with the accountant (Resolução CGSN 140/2018, art. 40). It lives in the single constant `DAS_WEEKEND_RULE`, default `'previous'`.
- **Dividends and IR.** In the Simples the dividends are exempt of IR only up to the presumed profit, unless the accountant keeps full bookkeeping. The app does not check this, and no copy says dividends are tax-free (the note under "Dividendos" says to confirm with the accountant).
- **Ignored for now:** holidays, the INSS ceiling. The Fator R target is a constant.
- **Disabling** the company keeps its data and stops the sync.
- **After the deploy (owner).** The migration drops the US-15 data but not the personal receitas it generated. Delete those receitas in Lançamentos before re-entering November and December, or the sync adds duplicates. Then confirm what was already paid.

#### Copy, pt-BR

- Navigation: nav "Empresa"; h1 "Empresa"; tab strip aria "Seções da empresa"; tabs "Visão geral", "Lançamentos", "Competência"
- Settings labels (new): "Saldo inicial da conta PJ", "Data do saldo inicial", "Dia do pagamento do pró-labore", "Dia de vencimento dos honorários", "Dias até os dividendos"
- Settings hints: "Dia do mês seguinte à competência. Em fim de semana, passa para o próximo dia útil." (both days), "Dias após o recebimento de cada nota. Em fim de semana, passa para o próximo dia útil."
- Settings heading "Categorias de despesa da empresa"; seeded categories "Tarifas bancárias", "Software", "Certificado digital", "Outros"
- Visão geral: tiles "Saldo da conta PJ", "A pagar no mês", "Livre para transferir", "Fator R"; sub-lines "Projetado no fim do mês: {valor}", "{n} vencimentos previstos", "1 vencimento previsto", "Nenhum vencimento previsto", "Já descontados os custos das notas recebidas", "A cobrir pela próxima nota: {valor}", "Projeção para {Mês}: {valor} · Meta de 28%: atingida" / "… abaixo"
- "Próximos vencimentos"; "Atrasado", "Hoje", "Amanhã", "Em N dias"; "Confirmar"; "“{descrição}” confirmado"; "Ver mais {n} previstos"; "Nenhum vencimento pendente."
- "Fluxo de caixa do mês"; columns "Data", "Lançamento", "Valor", "Saldo previsto"; "Saldo negativo"; "O saldo da conta fica negativo em {dd/mm}. Registre um aporte ou ajuste os dias de pagamento."; "Nada previsto em {Mês}."
- Chart "Entradas e saídas · últimos 12 meses"; legend "Faturamento", "Impostos e custos", "Enviado para a PF"; hint "Por data de caixa. Barra azul: pró-labore e dividendos enviados para a conta pessoal."; tooltip empty "Sem lançamentos"
- Kinds: "Faturamento", "Aporte", "Despesa", "DAS", "INSS", "IRRF", "Honorários contábeis", "Pró-labore", "Dividendos"; filter label "Tipo", option "Todos"
- Lançamentos: "Novo lançamento", "Editar lançamento", "Fechar", segment "Por mês | Todos" (aria "Modo de exibição"), status "Todos | Confirmados | Previstos" (aria "Filtrar por status"), search label "Buscar lançamentos da empresa", placeholder "Buscar descrição"
- Columns "Data", "Descrição", "Tipo", "Competência", "Status", "Valor", "Ações"; "Emitida em {dd/mm}"; "Confirmado", "Previsto"; marks "Ajustado", "Valor calculado: {valor}", "Nota excluída", "Sem receita na PF", "Recriar na PF", "Fora do saldo"
- "Editar {descrição}", "Excluir {descrição}", "Excluir “{descrição}”? Esta ação não pode ser desfeita.", "Remover “{descrição}”? Ele só volta com “Recalcular”.", "Cancelar", "Excluir", "Remover"
- Footer "{shown} de {total} lançamentos", "Entradas {x}", "Saídas {y}"; pager as US-04
- Empty: "Nenhum lançamento da empresa encontrado", "Ainda não há lançamentos neste mês.", "Nenhum lançamento corresponde aos filtros."
- Sheet: "Tipo", "Faturamento", "Despesa", "Aporte", "Data de emissão", "Data de recebimento", "Data", "Valor (R$)", "Descrição", "Descrição (opcional)", "Categoria", "Gerenciar categorias", "Confirmado", "Marque quando o valor já tiver saído ou entrado. Desmarcado, fica como previsto.", "A data de emissão define a competência: {Mês AAAA}.", "Adicionar lançamento", "Salvar alterações"
- Derived-edit notes: "Editar à mão tira este lançamento do cálculo automático. Use “Recalcular” na competência para voltar.", "Este lançamento está confirmado: o cálculo não o altera mais."
- Competência: headings "Faturamento", "Valores da competência", "Resultado", "Fator R", "Lançamentos da competência"; "Adicionar faturamento"; "Emitida em {dd/mm} · Recebida em {dd/mm}"; "Nenhum faturamento emitido em {Mês}."
- Values: "Alíquota do DAS", "Honorários contábeis", "Pró-labore bruto", "IRRF", "Salvar valores", "Confirmar pró-labore", "Pró-labore confirmado", "O valor só é fixado ao confirmar o pró-labore.", "Total do mês", "Valor fixo, como na folha do contador."; hints "Salário mínimo — meses iniciais", "Mínimo para manter o Fator R em 28%", "Salário mínimo — o Fator R se mantém sem mais"
- Result: "Faturamento", "DAS", "Custos fixos cobertos", "Dividendos", "INSS", "Pró-labore líquido", "Total para a conta pessoal", "A cobrir pela próxima nota", "O app não verifica a isenção de IR sobre os dividendos. Confirme com o contador."
- Fator R: "Fator R do mês", "Projeção para {Mês}", "—", "Meta de 28%: atingida" / "Meta de 28%: abaixo", "Meta de 28% (projeção): atingida" / "Meta de 28% (projeção): abaixo", "Pró-labore ÷ faturamento dos 12 meses anteriores. No início da atividade, só os meses desde a primeira competência."
- Derived list: "Lançamento", "Vencimento", "Valor", "Previsto", "Confirmado", "Ajustado", "Removido", "Valor calculado: {valor}", "Nota excluída"; "Recalcular"; "Refaz os lançamentos previstos desta competência a partir das notas e dos valores acima, desfazendo ajustes e remoções."
- Derived descriptions: "DAS {Mês} {Ano}", "DAS complementar {Mês} {Ano}", "INSS {Mês} {Ano}", "IRRF {Mês} {Ano}", "Honorários contábeis {Mês} {Ano}", "Pró-labore {Mês} {Ano}", "Dividendos {Mês} {Ano}"
- Toasts: "Lançamento adicionado.", "Lançamento atualizado.", "Lançamento excluído.", "Competência recalculada.", "Valores da competência salvos.", "Pró-labore confirmado.", "Receita recriada na PF.", plus the US-15 toasts "Empresa ativada.", "Empresa desativada.", "Configurações da empresa salvas."
- Validation: "Informe a data.", "Informe a data de emissão.", "Informe a descrição.", "Informe um valor maior que zero.", "Informe um valor válido.", "Escolha uma categoria.", "Informe uma alíquota entre 0% e 100%.", "A descrição deve ter no máximo 200 caracteres.", "Informe um dia entre 1 e 31.", "Informe um número de dias entre 0 e 31.", "Informe uma data válida.", "Escolha a primeira competência.", "Escolha uma categoria de receita."
- API errors: "Área da empresa desativada.", "Desmarque a confirmação antes de excluir.", "Confirme o pró-labore para informar o IRRF.", "A data é anterior ao saldo inicial.", "A competência é anterior à primeira competência.", "A primeira competência não pode mudar depois de registrar uma competência.", "O IRRF não pode passar do pró-labore menos o INSS.", "Este lançamento é calculado: só data, valor e descrição podem mudar.", "Confirme o pró-labore para fixar o valor.", "O pró-labore desta competência já foi confirmado.", "Só pró-labore e dividendos têm receita na pessoa física.", "A receita na PF já existe.", "Já existe uma categoria com esse nome.", "{nome} está em uso e não pode ser excluída", "Dê um nome para a categoria."
- Kept from US-15: the settings copy ("Ativar área da empresa", "Primeira competência", "Salário mínimo", "Meses iniciais", "Alíquota efetiva do DAS", "Categoria do pró-labore", "Categoria dos dividendos", the BRL note)

#### Copy, en

- Navigation: nav "Company"; h1 "Company"; tab strip aria "Company sections"; tabs "Overview", "Entries", "Month"
- Settings labels (new): "Opening balance of the company account", "Opening balance date", "Pro-labore payment day", "Accounting fee due day", "Days until dividends"
- Settings hints: "Day of the month after the invoice month. On a weekend, it moves to the next business day." (both days), "Days after each invoice is received. On a weekend, it moves to the next business day."
- Settings heading "Company expense categories"; seeded categories "Bank fees", "Software", "Digital certificate", "Other"
- Overview: tiles "Company account balance", "Due this month", "Free to transfer", "Fator R"; sub-lines "Projected at month end: {value}", "{n} dues expected", "1 due expected", "No dues expected", "After the costs of the invoices received", "To cover with the next invoice: {value}", "Projection for {Month}: {value} · 28% target: met" / "… below"
- "Upcoming dues"; "Overdue", "Today", "Tomorrow", "In N days"; "Confirm"; "“{description}” confirmed"; "See {n} more pending"; "No pending dues."
- "Cash flow of the month"; columns "Date", "Entry", "Amount", "Projected balance"; "Negative balance"; "The account balance goes negative on {dd/mm}. Add a contribution or adjust the payment days."; "Nothing expected in {Month}."
- Chart "Money in and out · last 12 months"; legend "Revenue", "Taxes and costs", "Sent to the personal account"; hint "By cash date. Blue bar: pro-labore and dividends sent to the personal account."; tooltip empty "No entries"
- Kinds: "Revenue", "Contribution", "Expense", "DAS", "INSS", "IRRF", "Accounting fee", "Pro-labore", "Dividends"; filter label "Type", option "All"
- Entries: "New entry", "Edit entry", "Close", segment "By month | All" (aria "Display mode"), status "All | Confirmed | Pending" (aria "Filter by status"), search label "Search company entries", placeholder "Search description"
- Columns "Date", "Description", "Type", "Month", "Status", "Amount", "Actions"; "Issued on {dd/mm}"; "Confirmed", "Pending"; marks "Adjusted", "Computed value: {value}", "Invoice deleted", "No personal income", "Recreate in personal ledger", "Not in the balance"
- "Edit {description}", "Delete {description}", "Delete “{description}”? This cannot be undone.", "Remove “{description}”? It only returns with “Recalculate”.", "Cancel", "Delete", "Remove"
- Footer "{shown} of {total} entries", "In {x}", "Out {y}"; pager as US-04
- Empty: "No company entries found", "There are no entries this month yet.", "No entry matches the filters."
- Sheet: "Type", "Revenue", "Expense", "Contribution", "Issue date", "Receipt date", "Date", "Amount ($)", "Description", "Description (optional)", "Category", "Manage categories", "Confirmed", "Check it when the money has already left or arrived. Unchecked, it stays pending.", "The issue date sets the month: {Month YYYY}.", "Add entry", "Save changes"
- Derived-edit notes: "Editing by hand takes this entry out of the automatic calculation. Use “Recalculate” on the month to bring it back.", "This entry is confirmed: the calculation no longer changes it."
- Month: headings "Revenue", "Month values", "Result", "Fator R", "Entries of the month"; "Add revenue"; "Issued on {dd/mm} · Received on {dd/mm}"; "No revenue issued in {Month}."
- Values: "DAS rate", "Accounting fee", "Gross pro-labore", "Income tax withheld (IRRF)", "Save values", "Confirm pro-labore", "Pro-labore confirmed", "The amount is only kept when you confirm the pro-labore.", "Month total", "Fixed value, as on the accountant's payslip."; hints "Minimum wage — initial months", "Minimum to keep the Fator R at 28%", "Minimum wage — the Fator R holds without more"
- Result: "Revenue", "DAS", "Fixed costs covered", "Dividends", "INSS", "Net pro-labore", "Total to the personal account", "To cover with the next invoice", "The app does not check the income tax exemption on dividends. Confirm with your accountant."
- Fator R: "Fator R of the month", "Projection for {Month}", "—", "28% target: met" / "28% target: below", "28% target (projection): met" / "28% target (projection): below", "Pro-labore ÷ revenue of the previous 12 months. At the start of the activity, only the months since the first month."
- Derived list: "Entry", "Due date", "Amount", "Pending", "Confirmed", "Adjusted", "Removed", "Computed value: {value}", "Invoice deleted"; "Recalculate"; "Rebuilds this month's pending entries from the invoices and values above, undoing adjustments and removals."
- Derived descriptions: "DAS {Month} {Year}", "Supplementary DAS {Month} {Year}", "INSS {Month} {Year}", "IRRF {Month} {Year}", "Accounting fee {Month} {Year}", "Pro-labore {Month} {Year}", "Dividends {Month} {Year}"
- Toasts: "Entry added.", "Entry updated.", "Entry deleted.", "Month recalculated.", "Month values saved.", "Pro-labore confirmed.", "Personal income recreated.", plus "Company turned on.", "Company turned off.", "Company settings saved."
- Validation: "Enter the date.", "Enter the issue date.", "Enter a description.", "Enter a value greater than zero.", "Enter a valid amount.", "Choose a category.", "Enter a rate between 0% and 100%.", "The description must have at most 200 characters.", "Enter a day between 1 and 31.", "Enter a number of days between 0 and 31.", "Enter a valid date.", "Choose the first month.", "Choose an income category."
- API errors: "Company area is turned off.", "Unconfirm the entry before deleting it.", "Confirm the pro-labore to enter the IRRF.", "The date is before the opening balance.", "The month is before the first month.", "The first month cannot change after a month has been recorded.", "The IRRF cannot be more than the pro-labore minus the INSS.", "This entry is computed: only date, amount and description can change.", "Confirm the pro-labore to fix the value.", "This month's pro-labore was already confirmed.", "Only pro-labore and dividends have a personal income entry.", "The personal income entry already exists.", "A category with this name already exists.", "{name} is in use and cannot be deleted", "Give the category a name."
- Kept from US-15: the settings copy ("Turn on the company area", "First month", "Minimum wage", "Initial months", "Effective DAS rate", "Pro-labore category", "Dividends category", the BRL note)
