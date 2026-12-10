# AGENTS.md

Painel administrativo do KL Club (`frontend-dashboard`), projeto do 3º semestre de ADS. O funcionário entra com e-mail e senha e acompanha os pedidos: Visão Geral (KPIs, tabela, distribuição de pagamentos e produtos mais vendidos do dia), Pedidos de Hoje (quadro com avançar e recusar), Histórico, Clientes, Cardápio (cadastro de produtos e categorias), Combos (pacotes de produtos com preço e pontos próprios) e KL CLUB (prêmios trocados por pontos). Consome a API real do `backend` (`http://localhost:8080`). Todos os blocos da Visão Geral vêm da API, nos 5 períodos.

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
- Para rodar, o backend precisa estar no ar com o MySQL e o seed (`../backend/README.md`). Os funcionários do seed usam a senha `Senha@123`.
- Não há testes automatizados. Valide as mudanças com o backend rodando, no navegador, conferindo os números com o banco.

## Estrutura (MVVM)

O código fica em `vite-project/src/`:

| Pasta | Papel |
|---|---|
| `model/api/httpClient.js` | `criarHttpClient(baseURL)`, o cliente padrão do `axios` e `ApiError` (`status`, `codigo`, `erros`, `message`, `cancelado`) |
| `model/services/` | Uma função por rota da API; devolvem os dados como a API manda |
| `model/constants/` | Enums e rótulos (`pedidos.js`), abas de período e os textos de cada uma (`periodos.js`), rotas e mensagens do login (`auth.js`) |
| `model/entities/pedido.js` | Funções puras de formatação (moeda, datas, itens, telefone, rótulos). Item com `recompensa: true` (trocado por pontos no totem, preço 0) aparece como "1× Nome (resgate)" e, no cartão da gestão, com valor "Grátis" |
| `model/entities/recompensa.js` | Funções puras do KL CLUB: código `#PRM-010`, validação do formulário (espelha o `RecompensaRequestDTO`, 1 a 100.000 pontos), produtos elegíveis, busca e filtros |
| `model/entities/combo.js` | Funções puras dos Combos: código `#CMB-001`, validação do formulário (espelha o `ComboRequestDTO`: até 50 produtos, cada um uma vez, quantidade de 1 a 99, pelo menos 2 unidades), referência do preço avulso e economia, produtos que bloqueiam a venda, busca e filtros |
| `model/entities/produto.js` | Funções puras do Cardápio: código `#PRD-01`, validação do formulário (espelha o `ProdutoRequestDTO` e o `CategoriaRequestDTO`), busca, filtros e paginação |
| `viewmodel/` | Hooks com estado e regras de cada tela; `useBloco` (bloco `{ status, data, error }`) e `usePolling` (30 s) |
| `view/` | `pages/`, `layout/AdminLayout`, `components/<Componente>/` (`.jsx` + `.module.css`) e `routes/RotaProtegida` |

Regras de dependência: a View não importa `axios` nem services; o ViewModel não tem JSX; o Model não conhece React. Componentes recebem tudo por props; só as páginas usam ViewModels.

## Convenções

- **Nomes de campo:** o front usa os nomes da API (`idPedido`, `statusPedido`, `dataHora`, `pontosGerados`, `usuario`, `nomeUsuario`, `observacoes`), sem camada de tradução. Os enums têm os mesmos valores da API (`LOCAL`, `RETIRADA`, `CREDITO`, `DEBITO` etc.).
- **O front não recalcula:** KPIs, percentuais, pontos, ranking e próximo status vêm da API. O front só formata.
- **Idioma:** código, nomes e textos em português, exceto termos técnicos de React.
- **Estilo:** CSS Modules por componente; tokens em `styles/global.css`.
- **Contraste (WCAG 1.4.3):** texto pequeno precisa de 4,5:1. Por isso `--pontos` é `#c2410c` (texto branco sobre ele: 5,2:1) e o âmbar dos pedidos novos tem uma variante para texto, `--status-novo-texto` (`#b45309`), usada no "Há X min" e no contador da coluna Novos; o `--status-novo` (`#d98a0b`) fica só para bordas e pontos. Confira o contraste antes de criar uma cor de texto nova.
- **Documentação:** mantenha este `AGENTS.md` e o `README.md` da raiz atualizados a cada mudança, na mesma alteração do código.

## Contrato com a API

As rotas, os códigos de erro e as regras completas estão em `../backend/README.md` e em `../backend/Especificação de Pedidos.md` (não versionada). Mudanças no contrato começam no backend.

| Tela | Rotas |
|---|---|
| Login | `POST /funcionarios/login` com `{ email, senha }` → `{ idFuncionario, nome, email, nivel, ativo }` |
| Visão Geral | `GET /pedidos/dashboard/kpis`, `/tabela`, `/pagamentos` e `/produtos-mais-vendidos`, com `periodo` = `HOJE`, `ONTEM`, `SEMANA` (segunda até hoje), `MES` ou `ANO` (do início até hoje). `kpis` traz `faturamentoAnterior`, `variacaoFaturamento` e `variacaoTicketMedio`, além dos números do período; a comparação é com ontem inteiro (HOJE), anteontem (ONTEM) ou os mesmos dias do período anterior (SEMANA, MES, ANO) |
| Pedidos de Hoje | `GET /pedidos/gestao/novos`, `/em-preparo`, `/prontos`, `/concluidos`; `PATCH /pedidos/{id}/avancar` e `/cancelar`, sem corpo |
| Histórico e selos | `GET /pedidos/historico` com `idPedido`, `nomeUsuario`, `dataInicio`, `dataFim`, `modalidade`, `ordenarPor=valor`, `direcao`, `pagina`, `tamanho` |
| Clientes | `GET /usuarios` → lista com todos os clientes, cada um `{ idUsuario, nome, cpf, telefone, pedidos }` com todos os pedidos e itens; sem paginação, busca nem totais (veja "Estado atual") |
| Cardápio | `GET /produtos` (todos, sem paginação; produto `{ idProduto, categoria: { idCategoria, nome, ativo }, nome, descricao, ingredientes, preco, pontuacao, imagem, disponibilidade }`) e `GET /categorias`; `POST /produtos` e `PUT /produtos/{id}` com `{ idCategoria, nome, descricao, ingredientes, preco, pontuacao, imagem }` (sem `disponibilidade`); `PATCH /produtos/{id}/disponibilidade` com `{ disponibilidade }`; `POST /categorias` com `{ nome }` |
| Combos | `GET /combos` (todos, sem paginação, ordenados por nome; `{ idCombo, nome, descricao, imagem, categoria, preco, pontuacao, ativo, disponivel, produtos: [{ produto, quantidade }] }`), `GET /produtos` e `GET /categorias`; `POST /combos` e `PUT /combos/{id}` com `{ nome, idCategoria, preco, pontuacao, descricao, imagem, produtos: [{ idProduto, quantidade }] }` (sem `ativo`; o combo nasce ativo); `PATCH /combos/{id}/ativo` com `{ ativo }`. Não há exclusão |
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
- **Ranking:** a API devolve até 5 itens entre produtos e combos; a tela mostra 3. O combo traz `tipo: "COMBO"`, `idCombo` e `idProduto` nulo, e aparece com o selo "Combo" (a chave React é `tipo-id`).
- **Combos** (`/combos`, item "Combos" do menu, entre Cardápio e KL CLUB): `useCombosViewModel` carrega `GET /combos`, `GET /produtos` e `GET /categorias`. No topo, o total de combos ativos e quantos ativos estão fora do totem; abaixo, busca (nome do combo, produto da composição, categoria ou código `#CMB-001`), filtros de status, venda no totem (`disponivel`) e categoria, e os cartões (`ComboCard`) paginados (6 por página). O cartão mostra a composição (produto indisponível riscado) e, num combo ativo com `disponivel: false`, quais produtos bloqueiam a venda. "Novo combo" e "Editar" abrem o `ComboModal`: categoria "Combos" pré-selecionada no cadastro (se existir e estiver ativa; o admin pode trocar), composição em linhas (produto + quantidade; cada produto uma vez; indisponíveis podem ser escolhidos, com aviso), referência do preço avulso com a economia do cliente e o status, aplicado por `PATCH .../ativo` depois de salvar, como no KL CLUB. `COMBO_NOME_EXISTENTE` aparece no nome; `COMBO_INVALIDO` e `PRODUTO_NAO_ENCONTRADO` na composição; `CATEGORIA_NAO_ENCONTRADA` na categoria; `COMBO_NAO_ENCONTRADO` recarrega a lista. Editar não muda pedidos já feitos (a API guarda a cópia da compra).
- **Combos nos pedidos:** o pedido traz `combos` (`nome`, `quantidade`, `valorTotal`, `produtos` com a cópia da compra). O cartão da gestão mostra o combo como linha própria, com a composição abaixo; as tabelas da Visão Geral e do Histórico o listam junto dos itens (`formatarItensEcombos`).
- **Distribuição:** crédito (grafite) e débito (grafite claro) aparecem separados.
- **Selos:** o item "Pedidos" do menu mostra os pedidos de hoje ainda não concluídos (Novos + Em Preparo + Prontos) e some quando o número é zero; a aba "Pedidos de Hoje" mostra a soma das 4 colunas; a aba "Histórico de Pedidos", o total do histórico. As contagens ficam em `contarHoje` (`useResumoPedidosViewModel`), e o quadro as informa ao layout depois de cada ação (`informarHoje`), sem esperar o polling.
- "Novo Pedido" e "Exportar" ficam desabilitados.
- **Clientes** (`/clientes`): uma única chamada a `GET /usuarios` alimenta a tela. No cabeçalho, o total de clientes; abaixo, 3 cartões (pontos acumulados no mês, ticket médio fidelizado e taxa de retorno em 30 dias, com `tom` laranja, neutro e verde no `KpiCard`) e a tabela paginada (10 por página), com o CPF parcialmente oculto. A busca (nome, telefone, CPF ou ID) filtra na hora e volta para a página 1. "Ver detalhes" abre o `ClienteDetalhes` com os pedidos do cliente (itens trocados por pontos com "(resgate)", combos pelo nome). Em erro, os cartões mostram "—" e a mensagem aparece na tabela.
- **Cardápio** (`/cardapio`, item "Cardápio" do menu): `GET /produtos` e `GET /categorias` alimentam a tela. No cabeçalho, o total de itens; abaixo, a busca (nome, descrição ou código: `#PRD-01`, `PRD01` ou `1`), o painel de filtros (categoria, com a contagem de produtos de cada uma, e disponibilidade) e a tabela paginada (10 por página). Busca e filtros voltam para a página 1. O toggle da linha chama `PATCH .../disponibilidade`. "Novo produto" e "Editar" abrem o `ProdutoModal`, que valida antes de enviar e, se a disponibilidade escolhida for diferente da que a API devolveu, faz o `PATCH` em seguida. "Nova categoria" abre o `CategoriaModal`. Nomes repetidos (`PRODUTO_NOME_EXISTENTE`, `CATEGORIA_NOME_EXISTENTE`) aparecem no campo do nome; `PRODUTO_NAO_ENCONTRADO` e `CATEGORIA_NAO_ENCONTRADA` recarregam as listas. Depois de cada ação, a lista local recebe o produto devolvido pela API, sem recarregar tudo, e um `Aviso` confirma o resultado.
- **KL CLUB** (`/club`, item "KL CLUB" do menu): `usePremiosViewModel` carrega `GET /recompensas` e `GET /produtos` (para escolher o produto do prêmio). No topo, o total de prêmios ativos; abaixo, busca (nome ou código `#PRM-010`), filtros de status e categoria e os cartões (`PremioCard`) paginados (6 por página). "Novo prêmio" e "Editar" abrem o `PremioModal`; o status muda por `PATCH .../ativo`. `RECOMPENSA_JA_CADASTRADA` e `PRODUTO_NAO_ENCONTRADO` aparecem no campo do produto; `RECOMPENSA_NAO_ENCONTRADA` recarrega as listas.
- **Períodos da Visão Geral:** as 5 abas (HOJE, ONTEM, SEMANA, MENSAL, ANUAL) estão ativas e refazem as 4 chamadas com o `periodo` escolhido. Os textos de cada período (títulos dos cartões, legendas de comparação, título e selo da tabela, filtro do ranking, mensagens de vazio) ficam em `model/constants/periodos.js`. Dos cartões, o front só formata o que a API manda; campo `null` some da legenda (ex.: sem pedidos no período anterior, não há comparação). O cartão do faturamento mostra o período anterior ("Ontem: R$ …" em HOJE) e a variação.

## Git

- Use o git apenas para verificação (`git status`, `git diff`, `git log`, `git show`, `git ls-files`).
- Não faça commits. Também não altere o stage, as branches, o histórico nem o remoto: commits e pushes são feitos pelo responsável pelo projeto.
- Deixe as alterações na working tree e informe o que mudou.

## Estado atual

- Integração com o backend concluída em 04/11/2026; os 5 períodos da Visão Geral passaram a vir da API em 09/12/2026 e o mock (`json-server`) foi removido. Não há indicadores de meta de faturamento, "via Totem", novos, fidelizados nem membros do clube: o backend não os calcula.
- Em modo dev, o `StrictMode` dispara cada efeito duas vezes, e a primeira leva de requisições é abortada. A aba Network mostra essas requisições como canceladas (a extensão do Chrome as exibe como `503`); não são erros da API.
- **Exceção à regra "O front não recalcula":** como o `GET /usuarios` não traz totais, a tela de Clientes calcula no front, em `model/entities/cliente.js`, os totais por cliente (`resumirCliente`, com as mesmas regras do `UsuarioService` do backend), os indicadores (`calcularIndicadores`), a busca (`filtrarClientes`) e a paginação (`paginar`). Quando o backend devolver esses dados prontos, o cálculo deve sair do front.
- **Mesma exceção no Cardápio:** como o `GET /produtos` não pagina nem filtra, a busca, os filtros, a contagem por categoria e a paginação são feitos no front (`model/entities/produto.js`). O mesmo vale para o KL CLUB (`model/entities/recompensa.js`) e para os Combos (`model/entities/combo.js`), já que `GET /recompensas` e `GET /combos` também não paginam nem buscam por texto. Nos Combos, o front ainda soma o preço avulso da composição (referência informativa, pedida pelo responsável) e deduz pela `disponibilidade` de cada produto quais bloqueiam a venda.
- O `detail` de alguns erros de parâmetro cita o nome técnico do campo (ex.: "O idPedido é inválido").
- Sem token, um funcionário desativado com a sessão aberta continua no painel até fechar a aba.
