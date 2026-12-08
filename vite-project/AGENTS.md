# AGENTS.md

Painel administrativo do KL Club (`frontend-dashboard`), projeto do 3º semestre de ADS. O funcionário entra com e-mail e senha e acompanha os pedidos: Visão Geral (KPIs, tabela, distribuição de pagamentos e produtos mais vendidos do dia), Pedidos de Hoje (quadro com avançar e recusar), Histórico, Clientes, Cardápio (cadastro de produtos e categorias) e KL CLUB (prêmios trocados por pontos). Consome a API real do `backend` (`http://localhost:8080`). Só os blocos da Visão Geral podem vir de um mock local (`db.json`), enquanto o backend não aceitar os 5 períodos (veja "Origem dos dados do dashboard").

## Ambiguidade

Sempre que houver ambiguidade, pergunte ao responsável pelo projeto qual caminho seguir antes de continuar. Não decida sozinho.

## Comandos

O projeto Vite fica em `vite-project/`. Rode os comandos a partir dessa pasta.

```bash
npm install
npm run dev       # front em http://localhost:5173
npm run lint      # oxlint
npm run build     # build de produção em dist/
npm run preview   # serve o build
```

- Exige Node 20.19+ ou 22.12+ (Vite 8).
- O endereço da API vem de `VITE_API_URL` (`.env`, fora do git; modelo em `.env.example`). Sem a variável, o `httpClient` usa `http://localhost:8080`.
- `VITE_DASHBOARD_API_URL` (opcional) muda só a origem da Visão Geral. Com ela apontando para o mock, rode `npm run dev:all` (mock na porta 3001 + front); sem ela, a Visão Geral usa `VITE_API_URL`.
- Scripts do mock: `npm run api` (só o mock), `npm run dev:all` (mock + front) e `npm run db:reset` (restaura o `db.json` a partir do `db.example.json`).
- Para rodar, o backend precisa estar no ar com o MySQL e o seed (`../backend/README.md`). Os funcionários do seed usam a senha `Senha@123`.
- Não há testes automatizados. Valide as mudanças com o backend rodando, no navegador, conferindo os números com o banco.

## Estrutura (MVVM)

O código fica em `vite-project/src/`:

| Pasta | Papel |
|---|---|
| `model/api/httpClient.js` | `criarHttpClient(baseURL)`, o cliente padrão do `axios` e `ApiError` (`status`, `codigo`, `erros`, `message`, `cancelado`) |
| `model/api/dashboardClient.js` | Cliente da Visão Geral: usa `VITE_DASHBOARD_API_URL` e, sem ela, `VITE_API_URL` |
| `model/services/` | Uma função por rota da API; devolvem os dados como a API manda |
| `model/constants/` | Enums e rótulos (`pedidos.js`), abas de período e os textos de cada uma (`periodos.js`), rotas e mensagens do login (`auth.js`) |
| `model/entities/pedido.js` | Funções puras de formatação (moeda, datas, itens, telefone, rótulos) |
| `model/entities/recompensa.js` | Funções puras do KL CLUB: código `#PRM-010`, validação do formulário (espelha o `RecompensaRequestDTO`, 1 a 100.000 pontos), produtos elegíveis, busca e filtros |
| `model/entities/produto.js` | Funções puras do Cardápio: código `#PRD-01`, validação do formulário (espelha o `ProdutoRequestDTO` e o `CategoriaRequestDTO`), busca, filtros e paginação |
| `viewmodel/` | Hooks com estado e regras de cada tela; `useBloco` (bloco `{ status, data, error }`) e `usePolling` (30 s) |
| `mock/`, `db.example.json` | Mock do dashboard (json-server): as 4 rotas `/pedidos/dashboard/*` com os 5 períodos, lendo o `db.json` (gerado do exemplo, fora do git) |
| `view/` | `pages/`, `layout/AdminLayout`, `components/<Componente>/` (`.jsx` + `.module.css`) e `routes/RotaProtegida` |

Regras de dependência: a View não importa `axios` nem services; o ViewModel não tem JSX; o Model não conhece React. Componentes recebem tudo por props; só as páginas usam ViewModels.

## Convenções

- **Nomes de campo:** o front usa os nomes da API (`idPedido`, `statusPedido`, `dataHora`, `pontosGerados`, `usuario`, `nomeUsuario`, `observacoes`), sem camada de tradução. Os enums têm os mesmos valores da API (`LOCAL`, `RETIRADA`, `CREDITO`, `DEBITO` etc.).
- **O front não recalcula:** KPIs, percentuais, pontos, ranking e próximo status vêm da API. O front só formata.
- **Idioma:** código, nomes e textos em português, exceto termos técnicos de React.
- **Estilo:** CSS Modules por componente; tokens em `styles/global.css`.
- **Documentação:** mantenha este `AGENTS.md` e o `README.md` da raiz atualizados a cada mudança, na mesma alteração do código.

## Contrato com a API

As rotas, os códigos de erro e as regras completas estão em `../backend/README.md` e em `../backend/Especificação de Pedidos.md` (não versionada). Mudanças no contrato começam no backend.

| Tela | Rotas |
|---|---|
| Login | `POST /funcionarios/login` com `{ email, senha }` → `{ idFuncionario, nome, email, nivel, ativo }` |
| Visão Geral | `GET /pedidos/dashboard/kpis`, `/tabela`, `/pagamentos` e `/produtos-mais-vendidos`, com `periodo` = `HOJE`, `ONTEM`, `SEMANA`, `MES` ou `ANO` (o backend atual só aceita `HOJE`) |
| Pedidos de Hoje | `GET /pedidos/gestao/novos`, `/em-preparo`, `/prontos`, `/concluidos`; `PATCH /pedidos/{id}/avancar` e `/cancelar`, sem corpo |
| Histórico e selos | `GET /pedidos/historico` com `idPedido`, `nomeUsuario`, `dataInicio`, `dataFim`, `modalidade`, `ordenarPor=valor`, `direcao`, `pagina`, `tamanho` |
| Clientes | `GET /usuarios` → lista com todos os clientes, cada um `{ idUsuario, nome, cpf, telefone, pedidos }` com todos os pedidos e itens; sem paginação, busca nem totais (veja "Estado atual") |
| Cardápio | `GET /produtos` (todos, sem paginação; produto `{ idProduto, categoria: { idCategoria, nome, ativo }, nome, descricao, ingredientes, preco, pontuacao, imagem, disponibilidade }`) e `GET /categorias`; `POST /produtos` e `PUT /produtos/{id}` com `{ idCategoria, nome, descricao, ingredientes, preco, pontuacao, imagem }` (sem `disponibilidade`); `PATCH /produtos/{id}/disponibilidade` com `{ disponibilidade }`; `POST /categorias` com `{ nome }` |
| KL CLUB | `GET /recompensas` (todas, sem paginação, ordenadas por pontos; `{ idRecompensa, produto, pontosNecessarios, ativo }`) e `GET /produtos`; `POST /recompensas` e `PUT /recompensas/{id}` com `{ idProduto, pontosNecessarios }`; `PATCH /recompensas/{id}/ativo` com `{ ativo }`. Não há exclusão |

- **Erros:** `ProblemDetail` com `codigo`. Conflito na gestão (`409`/`404`), `401` no login e falta de conexão têm textos próprios do front; os demais erros mostram o `detail` da API, ou a mensagem genérica se ele vier vazio. Num `400` de validação, o mapa `erros` (`{ campo: mensagem }`) do `ProblemDetail` fica em `ApiError.erros`, e o Cardápio mostra cada mensagem no seu campo.
- **Datas:** a API manda datas sem fuso, no horário de São Paulo. `lerDataApi` (`model/entities/pedido.js`) acrescenta `-03:00`, para a hora sair igual em qualquer fuso do navegador.
- **Dinheiro:** número em reais, formatado com `Intl.NumberFormat('pt-BR')`. Percentuais da distribuição, de pontos e "via Totem" são exibidos inteiros; variações (`variacao*`) aparecem com até uma casa decimal (`+9,2%`).

## Regras de tela

- **Sessão:** a API não gera token. A sessão (`sessionStorage`, chave `klclub.sessao`) guarda só o funcionário, e a `RotaProtegida` bloqueia as telas no front. Não há controle por `nivel`: todos veem tudo.
- **Pedido `PENDENTE`** (dinheiro, pago no balcão): o cartão fica com fundo e borda azul-petróleo (`--pagar-balcao` e `--pagar-balcao-bg`), para se distinguir dos já pagos, e mostra "Pagar no balcão" e o botão "Receber e aceitar", que pede confirmação e chama o mesmo `avancar`. Depois de recebido, o pedido está pago e volta à cor da coluna.
- **Pedido sem cliente:** o nome aparece como "Sem cadastro", em tom apagado, sem chip de pontos (na tabela da Visão Geral, "—").
- **Ordem das colunas:** Novos, Em Preparo e Prontos são filas (mais antigos no topo); Concluídos mostra os mais recentes no topo, na ordem que a API devolve. Ao avançar, `mover` põe o pedido no fim da coluna de destino, exceto em Concluídos, onde ele entra no topo.
- **Recusar** pede confirmação e chama `cancelar`; o texto não fala em estorno.
- **Conflito:** `409` ou `404` numa ação mostra "Este pedido já foi atualizado por outra pessoa" e recarrega as quatro listas. Dois "avançar" simultâneos movem o pedido duas etapas sem erro (comportamento aceito na spec).
- **Atualização automática** a cada 30 s, pausada com a aba oculta e durante uma ação.
- **Ranking:** a API devolve até 5 produtos; a tela mostra 3.
- **Distribuição:** crédito (grafite) e débito (grafite claro) aparecem separados.
- **Selos:** o item "Pedidos" do menu mostra os pedidos de hoje ainda não concluídos (Novos + Em Preparo + Prontos) e some quando o número é zero; a aba "Pedidos de Hoje" mostra a soma das 4 colunas; a aba "Histórico de Pedidos", o total do histórico. As contagens ficam em `contarHoje` (`useResumoPedidosViewModel`), e o quadro as informa ao layout depois de cada ação (`informarHoje`), sem esperar o polling.
- "Novo Pedido" e "Exportar" ficam desabilitados.
- **Clientes** (`/clientes`): uma única chamada a `GET /usuarios` alimenta a tela. No cabeçalho, o total de clientes; abaixo, 3 cartões (pontos acumulados no mês, ticket médio fidelizado e taxa de retorno em 30 dias, com `tom` laranja, neutro e verde no `KpiCard`) e a tabela paginada (10 por página), com o CPF parcialmente oculto. A busca (nome, telefone, CPF ou ID) filtra na hora e volta para a página 1. "Ver detalhes" abre o `ClienteDetalhes` com os pedidos do cliente. Em erro, os cartões mostram "—" e a mensagem aparece na tabela.
- **Cardápio** (`/cardapio`, item "Cardápio" do menu): `GET /produtos` e `GET /categorias` alimentam a tela. No cabeçalho, o total de itens; abaixo, a busca (nome, descrição ou código: `#PRD-01`, `PRD01` ou `1`), o painel de filtros (categoria, com a contagem de produtos de cada uma, e disponibilidade) e a tabela paginada (10 por página). Busca e filtros voltam para a página 1. O toggle da linha chama `PATCH .../disponibilidade`. "Novo produto" e "Editar" abrem o `ProdutoModal`, que valida antes de enviar e, se a disponibilidade escolhida for diferente da que a API devolveu, faz o `PATCH` em seguida. "Nova categoria" abre o `CategoriaModal`. Nomes repetidos (`PRODUTO_NOME_EXISTENTE`, `CATEGORIA_NOME_EXISTENTE`) aparecem no campo do nome; `PRODUTO_NAO_ENCONTRADO` e `CATEGORIA_NAO_ENCONTRADA` recarregam as listas. Depois de cada ação, a lista local recebe o produto devolvido pela API, sem recarregar tudo, e um `Aviso` confirma o resultado.
- **KL CLUB** (`/club`, item "KL CLUB" do menu): `usePremiosViewModel` carrega `GET /recompensas` e `GET /produtos` (para escolher o produto do prêmio). No topo, o total de prêmios ativos; abaixo, busca (nome ou código `#PRM-010`), filtros de status e categoria e os cartões (`PremioCard`) paginados (6 por página). "Novo prêmio" e "Editar" abrem o `PremioModal`; o status muda por `PATCH .../ativo`. `RECOMPENSA_JA_CADASTRADA` e `PRODUTO_NAO_ENCONTRADO` aparecem no campo do produto; `RECOMPENSA_NAO_ENCONTRADA` recarrega as listas.
- **Períodos da Visão Geral:** as 5 abas (HOJE, ONTEM, 7 DIAS, MENSAL, ANUAL) estão ativas e refazem as 4 chamadas com o `periodo` escolhido. Os textos de cada período (títulos dos cartões, legendas de comparação, título e selo da tabela, filtro do ranking, mensagens de vazio) ficam em `model/constants/periodos.js`. Dos cartões, o front só formata o que a API manda; campo `null` some da legenda.

## Origem dos dados do dashboard

Enquanto o backend só aceita `periodo=HOJE`, a Visão Geral lê do mock (`VITE_DASHBOARD_API_URL=http://localhost:3001`), que segue o formato das respostas do backend e aceita os 5 períodos. Para passar ao backend, remova `VITE_DASHBOARD_API_URL` do `.env`: nenhum código muda. O mock serve as mesmas rotas e os mesmos parâmetros (`periodo`, `pagina`, `tamanho`), devolve `PARAMETRO_INVALIDO` para período desconhecido e aceita `?_delay=800` e `?_erro=500` para simular lentidão e falha.

Campos que o backend precisa devolver para os 5 períodos (os quatro primeiros já existem em `kpis`; os demais são novos e todos podem vir `null`):

| Rota | Campos |
|---|---|
| `kpis` | `faturamento`, `quantidadePedidos`, `variacaoPedidos`, `ticketMedio`, `ticketMedioAnterior`, `clientesAtendidos` |
| `kpis` (novos) | `metaFaturamento` (só HOJE), `faturamentoAnterior`, `variacaoFaturamento`, `variacaoTicketMedio`, `percentualTotem`, `clientesNovos` (SEMANA), `clientesFidelizados` (MES), `membrosClube` (ANO) |
| `tabela`, `pagamentos`, `produtos-mais-vendidos` | Mesmo formato de HOJE, calculado para o período |

## Git

- Use o git apenas para verificação (`git status`, `git diff`, `git log`, `git show`, `git ls-files`).
- Não faça commits. Também não altere o stage, as branches, o histórico nem o remoto: commits e pushes são feitos pelo responsável pelo projeto.
- Deixe as alterações na working tree e informe o que mudou.

## Estado atual

- Integração com o backend concluída em 04/11/2026. O mock voltou só para a Visão Geral (`mock/`, `db.example.json`, scripts `api`, `dev:all` e `db:reset`), usando o `json-server` e o `concurrently` que já estavam no `package.json`.
- Em modo dev, o `StrictMode` dispara cada efeito duas vezes, e a primeira leva de requisições é abortada. A aba Network mostra essas requisições como canceladas (a extensão do Chrome as exibe como `503`); não são erros da API.
- **Exceção à regra "O front não recalcula":** como o `GET /usuarios` não traz totais, a tela de Clientes calcula no front, em `model/entities/cliente.js`, os totais por cliente (`resumirCliente`, com as mesmas regras do `UsuarioService` do backend), os indicadores (`calcularIndicadores`), a busca (`filtrarClientes`) e a paginação (`paginar`). Quando o backend devolver esses dados prontos, o cálculo deve sair do front.
- **Mesma exceção no Cardápio:** como o `GET /produtos` não pagina nem filtra, a busca, os filtros, a contagem por categoria e a paginação são feitos no front (`model/entities/produto.js`). O mesmo vale para o KL CLUB (`model/entities/recompensa.js`), já que `GET /recompensas` também não pagina nem filtra.
- O `detail` de alguns erros de parâmetro cita o nome técnico do campo (ex.: "O idPedido é inválido").
- Sem token, um funcionário desativado com a sessão aberta continua no painel até fechar a aba.
