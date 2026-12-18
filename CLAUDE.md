# Arado

Jogo de fazenda casual em 3D no navegador (gênero "fazendinha": arar, plantar, esperar pelo relógio de verdade,
colher, subir de nível e liberar sementes e terreno). Nome escolhido pelo Rafael em 2026-12-14.
Domínio **arado.cc**, registrado no Route 53 em 2026-12-14 (conta pessoal, perfil `default`, vence em 2027-12-14,
renovação automática desligada); hosted zone `Z02059032M0DTF5VT0N8B`. Compras só com o OK dele.
Responder em **português do Brasil**. Gerenciador de pacotes: **pnpm**.

Irmão do Kaitenmate (`../kaitenmate`), da Retrucada (`../retrucada`) e do Gatobu (`../gatobu`): dá para ler e copiar
de lá, mas **nunca altere nada nessas pastas**. O visual saiu do cel shading do Gatobu e virou ilustração a nanquim
(`src/toon.ts`): contorno grosso de pena, luz e sombra chapadas de gibi (sem hachura: riscado preso na tela anda com a câmera e o
Rafael não gostou), céu e chão de palha amarelos,
cores da paleta `COR` em `src/models.ts`, risquinhos com `risco()`.

- Jogo original: nada de nomes, personagens, arte ou telas de jogos de fazenda existentes.
- `src/rules.ts`: regras puras (sem three.js nem DOM, tempo passado de fora). Crescimento pelo `Date.now()`:
  a planta guarda quando foi plantada. `pnpm test` antes de commitar mudança de regra.
- Camada roguelike (escolhida pelo Rafael em 2026-12-14: "feira + temporadas", o sítio nunca é apagado). Feita:
  feira do dia (3 cartas sorteadas por `sorte` do save + dia local, troca paga), mão de cartas (`mao`, até 6), efeitos
  por contador (`efeitos`) e chuva (`chuvas`: janelas em que tudo cresce `mult`x; o crescimento é `crescido` em
  `rules.ts`). Também feitos (2026-12-14): vizinhança (`dom` de cada cultura, `bonusDe`, `adiantoPlantio`), sorte na
  colheita (gigante, dourada, semente extra; `colher` recebe o `rnd`), pedidos (`pedidos`, troca a cada `RODADA`),
  eventos por janela de 3 h sorteados pela `sorte` (`atualizar`: praga em `plot.praga`, geada é uma chuva de mult 0,
  viajante em `visita`), estação semanal com meta e relíquias (`est`, `escolha`, `rel`), dias seguidos (`seq`) e
  almanaque (`col`, `vistos`). Interface disso em `src/painel.ts`. Notificação push ainda não existe.
- Culturas (`CROPS`, na ordem em que liberam): 15 (a cana entrou com o engenho, rebrota sozinha: `chanceSemente` 1). Em 2026-12-14 o Rafael pediu "mais sementes diferentes" e entraram
  rabanete, feijão, trigo, pimenta, abacaxi e uva, cada uma com um jeito próprio (`dom`): vizinhas diferentes, semente
  extra (`chanceSemente`), dourada fácil (`chanceDourada`), vale mais no pé (`PIMENTA_PASSO`), sem chuva, beirada
  (`naBeirada`). Cultura nova pede: linha em `CROPS`, modelo em `PLANTAS`/`LAYOUT` no `models.ts`, estação que a vende
  (`ESTACOES`) e, de preferência, uma receita. Mais demorada rende menos por segundo e mais por toque.
- Bandeja de sementes (`bandeja()` no `main.ts`, refeita em 2026-12-14): pacotinhos das liberadas, as duas próximas
  trancadas e o resto num "+N" que abre o caderno; `#ficha` é a ficha da semente (toque ou mouse em cima); a bandeirinha
  marca o que `procuradas()` devolve (pedido, tarefa do dia, meta da estação).
  Atalho dos pedidos (2026-12-15, o Rafael queria saber o que plantar para entregar): o que falta no celeiro tem botão
  "Plantar" nos pedidos e na encomenda (`Jogo.plantar` no `painel.ts` clica o pacotinho); o pedido mostra o que já
  cresce (`naHorta`) e `procuradas()` desconta isso da bandeirinha. No mesmo dia, moinho e engenho: a janela `#fabrica` mostra os
  produtos sempre (sem escolher vaga antes); o toque faz na primeira vaga livre ou, faltando ingrediente, vai plantar.
- Tarefa tem que dizer o que fazer (2026-12-14: o Rafael não entendeu "Colha uma gigante ou dourada", achou que
  faltava dizer a planta): toda tarefa tem miniatura (`iconeTarefa` em `objetivos.ts`) e uma linha de como se faz
  (`dicaTarefa`); a de sorte diz que vale qualquer planta (`notaTarefa`).
- Ritmo rápido (pedido do Rafael em 2026-12-14: "sempre ter coisa acontecendo", joga, sai e volta): culturas de 15 s a
  2 h, eventos por hora, e tarefas fora da horta, cada uma com seu relógio: ninho (`ninho`, ovos), laranjeiras
  (`arvores`) e cozinha da casa (`fogao`, `RECEITAS`; só começa com os ingredientes no celeiro).
  Estoque (2026-12-14, pedido do Rafael: "ao invés de vender direto"): a colheita vai para `estoque` (colheitas, ovos,
  laranjas; `guardar`, capacidade `capacidade`/`s.celeiro`, cheio vende o resto), o bônus paga na hora; pedidos se
  entregam do estoque (`entregarPedido`). Mercado (2026-12-14, pedido do Rafael: preço dinâmico, "voltar em horários
  específicos"): o preço de venda muda a cada hora cheia (`mercado`, `precoAgora`, `HORA_MERCADO`; uma coisa em `ALTA`,
  outra em `BAIXA`, sorteado pela `sorte`); `precoDe` é o de tabela. Pedidos e pratos não mudam com o mercado.
  Janelas em `src/tarefas.ts`: `#celeiro` (mercado, estoque, galinheiro) e `#cozinha` (fogões; a cozinha fica na casa,
  `CASA` no `scene.ts`, porque o Rafael perguntou "por que a cozinha fica no celeiro e não na casa?").
  Galinheiro (2026-12-14): `galinheiro`, `galinhas` (4 a 10), ovos contados só com as galinhas acordadas
  (`acordadas`, `dormindo`: dormem de `DORME` a `ACORDA` no dia do jogo); `ovosP` guarda o que já estava no ninho. Na cena,
  `GALINHEIRO` no `scene.ts` e o modelo `galinheiro()` (porta e rampa em `GALINHEIRO_PORTA`/`GALINHEIRO_RAMPA`). Na tela: `src/tarefas.ts` (bolinhas que seguem a câmera em cima do ninho, das laranjeiras, do celeiro e da casa;
  posições em `NINHO`, `LARANJEIRAS`, `CELEIRO`, `CASA` no `scene.ts`).
- Obras (2026-12-14, o Rafael juntou 25 mil moedas num dia e não tinha mais o que comprar): `MELHORIAS` (5 níveis cada,
  `melhorias` no save, `melhorar`; o regador grava a velocidade na planta, `Plot.v`; as panelas de ferro gravam tempo e
  valor na panela, `Panela.d`/`Panela.v`) e `CRIACOES` (curral com vacas → leite, apiário com colmeias → mel; `criacao`
  no save, `{ n, t, p }` como o ninho). Janela `#obras` em `src/tarefas.ts` (o galinheiro também está lá); na cena,
  `CURRAL`, `APIARIO` e `placaObra()` marcando o lugar antes de construir. Os preços são o ralo das moedas do meio do
  jogo: subir preço é melhor do que deixar sobrar moeda sem destino.
- Próximo passo sempre na tela (2026-12-14, pedido do Rafael: "mais viciante e legal"): guia do começo (`OBJETIVOS`,
  `guia` no save guarda a posição: objetivo novo só no fim da fila) e, acabado o guia, tarefas do dia (`dia`,
  `tarefasDeHoje`, três sorteadas pela `sorte` + dia local, baú em `abrirBau`). Tudo conta por `feito()` nas regras; o
  prêmio só entra no toque (`receberObjetivo`, `receberTarefa`). Na tela: `src/objetivos.ts` (etiqueta `#objetivo` e
  janela `#tarefas-dia`). Colheita em série (`premiarSerie`, contador `#serie` no `main.ts`), janela de nível novo
  (`novidadesDoNivel`, `festaDoNivel`: espera a pessoa parar de mexer na roça) e resumo de quem volta (`prontos`,
  `resumoDaVolta`; o título da aba conta o que está pronto quando ela está escondida).
- Dificuldade (2026-12-15, o Rafael: "ainda não vi praga ou coisas que dificultam o jogo, só vejo coisa pra comprar"):
  a praga pega planta pronta também, vem em duas com `PRAGA_DUPLA` plantas, passa para uma vizinha só e mata em
  `PRAGA_MATA` (`Plot.morta`: fica seca no canteiro, `murcha()` no `models.ts`, até arrancar). Corvos (`pousarCorvo`,
  `corvoComeu`, `espantar`; nível `NIVEL_CORVO`): só com o jogo aberto, o relógio é do `main.ts` (`corvos()`), nada no
  save; pousa em planta crescida e come em `CORVO_COME` se ninguém tocar. Enxada (pedido dele: plantou tudo igual e
  chegou pedido urgente): primeira da bandeja, `acaoPara(..., enxada)` vira `arrancar` (sem devolver a semente; larga
  sozinha em `ENXADA_LARGA`). Quem some por horas perde umas plantas, nunca a roça inteira.
- Ver e prevenir (2026-12-15, o Rafael: "plantações sumindo sem razão aparente", geada e cobrir "sem indicação
  visual"; pediu análise pelas heurísticas de Nielsen): toda ameaça tem plaquinha, marca na cena, linha no diário e
  um jeito de evitar. Diário da roça (`Save.diario`, `Registro`, `anotar`; janela `#diario` no `painel.ts`, plaquinha
  "perdeu N plantas"). Geada na cena (`geando`: `Ceu.gear`, `M.gelo`, `#geada-tela`) e cobertura (`Save.coberta`,
  `cobertas`, `M.palha`). Corvo só vem com gesto recente (`CORVO_PARADO` no `main.ts`) e deixa `M.penas`. Proteções
  nas obras: `joaninha` (`pragaMata`, `JOANINHA_EVITA`) e `latas` (`tempoDoCorvo`, `esperaDoCorvo`). Ameaça nova
  tem que seguir o mesmo molde. Nos testes, `sitio()` tem semente fixa.
- Arredores (2026-12-15, o Rafael: "parece que o mundo acaba muito abrupto"): `arredores()` no `scene.ts`, com lugar
  fixo (sorteio com semente): `ESTRADA` (sai da porteira e some na direção `SAIDA`, onde os morros abrem), `CAMPOS`,
  `PASTOS`, mata instanciada (`M.mata`, árvores de poucas faces), casa do vizinho, moinho e duas fileiras de morros
  (`M.serra`; névoa de 45 a 130). Tudo de longe vai numa malha só por tipo e não faz sombra. No mesmo dia: vaca
  remodelada e maior (`VACA`, curral `CURRAL_L`/`CURRAL_P`) (curral aumentado no mesmo dia, o Rafael: "as vacas estão num espaço muito pequeno") e galinhas menores (`TAM_GALINHA`).
- Vaca (refeita duas vezes em 2026-12-15; o Rafael: "as pernas estão estranhas", "a vaca é outro bicho" que a galinha,
  e depois "ainda está muito feia" para a versão de proporção realista): tem que ser gordinha e simples como a
  galinha, de cabeça grande com a cara para a frente, formas redondas (forma quadrada faz a sombra chapada cair em
  polígono) e sem anel de contorno nas juntas. `vaca(tipo)` no `models.ts`: corpo `VACA_CORPO` com o couro em
  textura (`couro`); cada perna é uma `SkinnedMesh` só com três ossos (`pernaGeo`: coxa, canela, casco), dobrada
  por `pisarVaca` (joelho para a frente, jarrete para trás). O andar é `posarVaca` no `scene.ts`: quatro tempos
  (trás, frente do mesmo lado, depois o outro lado), casco parado no chão enquanto apoia (`VACA_PASSO`,
  `VACA_APOIO`; o ciclo avança pela distância andada, senão o casco patina).
- Depois do nível 10 (2026-12-15, o Rafael no nível 20: "não tem mais nada pra desbloquear"; ele escolheu nível que
  vale algo, fábricas/encomenda e enfeites/exposição): prêmio em todo nível de `NIVEL_PREMIO` em diante
  (`premioDoNivel`, `receberNivel`, `Save.niv`; save antigo recebe do 11 até o atual, na janela `#subiu`), maestria
  (`estrelas` pelo `col`, `metaEstrelas`, bônus em `bonusDe`/`adiantoPlantio`/`chanceDourada`), moinho e engenho
  (`FABRICAS`, `PRODUTOS`, `Save.fabrica`; itens novos no `ITEM`, `Receita.itens`; janela `#fabrica` e bolinhas em
  `tarefas.ts`, lugar em `FABRICA_LUGAR` no `scene.ts`), encomenda do vizinho (`Save.enc`, janela de
  `ENCOMENDA_DIAS`, `levarEncomenda`; em cima dos pedidos), enfeites (`ENFEITES`, `Save.enf`, lugar fixo em
  `ENFEITE_LUGAR`, modelos `enfeite*`) e exposição da semana (`Save.expo`, `PESO_KG`, `FITAS`; no caderno; ranking em
  `/v1/expo` com a nota "vezes o peso comum", item `EXPO#semana` no servidor).
- Voltar (2026-12-15, o Rafael pediu teoria de retenção e mandou fazer "de 1 a 9"): culturas de plantar e sair
  (`CULTURA_LONGA`, 6 h ou mais: mandioca 8 h, café 12 h com `CAFE_MANHA`, algodão 24 h com `ALGODAO_JANELA`; fora dos
  pedidos e das tarefas do dia), hora marcada (`agenda`, chip `agenda` no `painel.ts`), aviso no celular por web push
  (`avisoDaRoca`, silêncio das 22h às 8h; `src/avisos.ts`, `public/sw.js`, `public/manifest.webmanifest`; servidor:
  `marcarAviso`/`mandarAvisos` em `server/app.ts`, cron `Avisos` de 5 min em `server/avisos.ts`, secrets `VapidPublic` e
  `VapidPrivate`; sem elas o push fica desligado; no dev o par é gerado na hora), presente da volta (`Save.pres`,
  `presenteDaVolta`, janela `#presente`), folga da sequência (`seq.f`, `FOLGA_DIAS`) e as bolinhas `#sequencia` nas
  tarefas, tarefa `abrir` que já vem feita, `quaseLa` na etiqueta quando as tarefas acabam, sítio novo com alfaces
  prontas (`comecoPronto`) e sem a abertura. `pnpm economia` imprime a tabela de rendimento por toque e por hora.
  Eventos para medir a volta: `saiu`, `plantou_longa`, `presente`, `aviso_*`, `veio_do_aviso`.
- Braçada (2026-12-18, o Rafael: "está muito comum, muito simples, não tem nada de legal ao jogar, nada de
  recompensador"; pediu para reimaginar a jogabilidade): colher virou jogada. As colheitas seguidas, cada uma colada na
  anterior (`colados`, vale a diagonal), formam um traço (`Elo`); `avaliarBracada` dá as jogadas (fio `FIO_PCT` por
  planta, carreira de iguais em fila até 5, sortida de culturas diferentes, roça inteira) e `fecharBracada` paga o bônus
  em moedas em cima do lucro do traço (`valorDeJogada`: venda menos semente, para a alface de 15 s não dominar), carimba
  o livro (`MARCOS`, prêmio na primeira vez), guarda o recorde e junta capricho (`caprichoDe`) para a prenda do dia
  (`PRENDAS`, três por dia; `Save.jog.esc` são as três cartas para escolher, `escolherPrenda`). `jogadaDoDia` vale o
  dobro. Tudo em `Save.jog` (`Jogadas`). Na tela: `emendar`/`fecharFio` no `main.ts` (a faixa `#fio`, a janela
  `#prenda`; o traço fecha `FIO_ESPERA` depois da última colheita com o dedo fora, ou quando a próxima não está colada),
  `Fazenda.fio()` desenha a linha dourada, o livro fica no caderno (`jogadasHtml`). `prontasJunto` e `emendaveis` dão as
  dicas de plantio e de colheita. Tarefa e objetivo `fio` contam pelo traço mais comprido (`feitoAte`). A série antiga
  saiu (ficou só `xpDaSerie`). Jogada nova: entra em `avaliarBracada`, ganha linha em `MARCOS` e ícone em `JOGADA_SVG`.
  `pnpm economia` imprime traços de exemplo.
- Sol: dia do jogo de 12 min (`horaDoJogo`), só enfeite; céu, luz e chuva em `src/ceu.ts`, interface das cartas em
  `src/cartas.ts`.
- Não mude o `id` de uma cultura ou de uma carta nem o formato do save sem migrar (`validar` em `rules.ts`, chave `arado:v1`
  no localStorage).
- `src/models.ts`: modelos com `col()` e `bake` (poucos desenhos por quadro); `src/scene.ts` desenha o save.
- Interface (`src/style.css`): o mesmo desenho a nanquim da roça. Etiquetas de papel creme com contorno torto e sombra
  de tinta deslocada: são SVGs usados como `border-image` (variáveis `--cx-*`; a classe escolhe a cor com `--cx`), o
  nível é uma roseta de prêmio (`--roseta`), `--risco` é a hachura. Verde da folha, vermelho do celeiro, amarelo só
  na moeda; fontes Londrina Solid (títulos, 900) e Fredoka (texto), as duas com o "a" de um andar; a marca se escreve "arado", em minúsculas. Sem emoji; ícones desenhados. Animações respeitam prefers-reduced-motion.
- Tela pequena (2026-12-16, o Rafael: "tem muitos elementos na tela agora, no mobile é um inferno jogar"): em celular
  (`telaPequena` no `tarefas.ts`, a mesma consulta no fim do `style.css`) a coluna `.lado`, os ajustes e a mão de cartas
  moram no cartão `#menu`, aberto por `#btn-menu` (um pontinho só, `marcarMenu` no `main.ts`); a etiqueta da tarefa fica
  numa linha. Na roça só fica o que se usa a toda hora: coisa nova entra no menu ou numa janela, não em mais um botão
  fixo. Pontinho vermelho só para o que pede toque agora; bolinha de relógio é `espera` (pequena, parada).
- Conta opcional (login por código no email, molde do Gatobu): guarda o sítio na nuvem. `server/` (API `/v1`, igual
  no Node local e na Lambda; layout das chaves no topo de `server/app.ts`), `src/conta.ts` (entrar e sincronizar: ao
  entrar fica o mais adiantado, `escolherAoEntrar` em `rules.ts`; depois vale o último a mexer). Sem servidor, o jogo
  segue só no localStorage. `pnpm dev` sobe a API em memória (porta 8790) e o Vite; o código de login vem preenchido.
- Emails em `packages/emails` (react-email, `pnpm emails` abre a prévia na porta 3001); o servidor só chama
  `loginCodeEmail` de `@arado/emails`.
- Infra em `sst.config.ts` (SST v4, sa-east-1, perfil `default`): site em arado.cc, API em api.arado.cc, DynamoDB,
  SES de noreply@arado.cc. Deploy só com o OK do Rafael.
- Pegada: o script do site entra com o id em `PEGADA_SITE` (`sst.config.ts`); eventos do navegador em
  `src/analytics.ts`, do servidor em `server/analytics.ts` (secret `PegadaKey`). Nada de email nas props.
- Versões e changelog como na Retrucada: `src/changelog.ts` é a fonte das Novidades (no jogo, em /novidades, no feed
  novidades.xml que o Pegada lê, no CHANGELOG.md e nos Releases). Mudou algo para quem joga: commit `feat:`/`fix:` com
  uma entrada `version: NEXT, date: ''` no topo, escrita para quem joga. Sem ela, a versão não sai nem vai para
  produção; `chore:`, `refactor:`, `docs:` não lançam. O semantic-release (release.config.js) carimba a versão.
- Repositório privado rfoel/arado. Cada push na `main` testa, lança a versão e faz o deploy de produção
  (`.github/workflows/release.yml`, OIDC: papel `DeployRole` do `sst.config.ts`, em `AWS_DEPLOY_ROLE`, variável do
  repositório; o papel só aceita o environment `production`). Push na `main` é deploy: só com o OK do Rafael.
- Depurar no console: `arado.save`, `arado.adiantar(segundos)`, `arado.hora(0 a 1)` (fixa a hora do céu; `null` volta),
  `arado.olhar([x, y, z], [x, z])` (põe a câmera), `arado.galinhas` (o que cada galinha está fazendo), `arado.vacas` (as vacas da cena: dá para mexer em `alvo`, `espera`, `ciclo`), `arado.corvo()` (chama um corvo agora).
- SEO no `<head>` do `index.html` (canonical, Open Graph, JSON-LD), `public/robots.txt`, `public/sitemap.xml` e
  `public/og.jpg` (1200x630, captura do jogo com a marca; refazer quando o visual mudar). Slogan: "Plante hoje, colha
  amanhã." (escolhido pelo Rafael; ele não quer "fazendinha 3D grátis no navegador": genérico).
