// Novidades de cada versão: fonte única. Aparece no jogo (Ajustes → Novidades), na página /novidades e no feed
// novidades.xml (scripts/news-page.ts; o widget do Pegada lê o feed), no CHANGELOG.md e nas notas dos Releases do
// GitHub (scripts/changelog.ts). Escrito para quem joga, em português.
//
// Mudou algo para quem joga: adicione no TOPO uma entrada com version NEXT e date '' no mesmo commit (feat: ou fix:).
// No push para a main, o semantic-release calcula o número pelos commits, troca o NEXT pela versão e pela data, sobe o
// package.json e cria a tag e o Release (release.config.js). Um feat:/fix: sem entrada NEXT não é lançado (nem vai
// para produção).

export interface Release {
  version: string;
  /** AAAA-MM-DD */
  date: string;
  /** Uma frase curta sobre a versão. */
  title: string;
  changes: string[];
}

/** Versão ainda não lançada: o semantic-release troca pelo número e pela data ao lançar. */
export const NEXT = 'next';

/** Todas as entradas, a mais nova primeiro (incluindo a NEXT, para os scripts). */
export const ENTRIES: Release[] = [
  {
    version: '0.25.0',
    date: '2026-12-18',
    title: 'A braçada: colher virou jogada',
    changes: [
      'Colher não é mais um toque por planta. Arraste o dedo pelas plantas prontas coladas, sem soltar (vale a diagonal): elas se emendam num traço só, a braçada, e cada planta emendada faz o traço render mais.',
      'O traço tem jogadas. Fio: quanto mais comprido, melhor. Carreira: 3, 4 ou 5 plantas iguais em fila. Sortida: 3 ou mais culturas diferentes no mesmo traço. Roça inteira: os 25 canteiros de uma vez. As jogadas se somam e o bônus cai em moedas na hora.',
      'Plantar agora é desenhar o traço de depois: o que fica colado em quê e o que amadurece junto. Ao plantar, o canteiro avisa quando a planta vai ficar pronta junto com a vizinha.',
      'Livro de jogadas, no caderno: 14 jogadas para fazer pela primeira vez, cada uma com prêmio em moedas e, nas maiores, uma carta. Ele guarda também o seu traço mais comprido e o maior bônus.',
      'Prenda do capricho: jogada boa em traço comprido junta capricho, e a medida cheia dá uma carta à sua escolha entre três. São até três prendas por dia.',
      'Jogada do dia: todo dia uma das jogadas (fio, carreira ou sortida) vale o dobro. Ela aparece nas tarefas do dia e no caderno.',
      'Uma linha dourada na roça mostra o caminho do traço, e a faixa em cima mostra as plantas emendadas e o bônus subindo.',
      'Tarefa nova no dia: emendar um traço de um certo tamanho. E um objetivo novo no fim do guia apresenta a braçada para quem já joga.',
      'A colheita em série deu lugar à braçada: o xp do traço comprido continua.',
    ],
  },
  {
    version: '0.24.0',
    date: '2026-12-16',
    title: 'Tela mais limpa no celular',
    changes: [
      'No celular, feira, pedidos, celeiro, cozinha, obras, caderno e ajustes saíram do lado da tela e foram para um botão só, no canto de cima. Um pontinho nele avisa quando tem algo esperando lá dentro.',
      'As cartas da mão também ficam nesse menu, em vez de tapar a roça. O botão mostra quantas você tem.',
      'A tarefa da vez ficou numa linha só, com o que fazer e quanto falta. O prêmio e as outras tarefas aparecem ao tocar nela.',
      'Menos pontinhos vermelhos: a cozinha só avisa quando tem prato pronto e o celeiro só quando está cheio. O que está pagando o dobro continua na bolinha verde em cima do celeiro.',
      'As bolinhas de relógio da cozinha, do moinho e do engenho ficaram menores e paradas. Só balança o que está pronto para pegar.',
    ],
  },
  {
    version: '0.23.0',
    date: '2026-12-15',
    title: 'Plante antes de sair, colha na volta',
    changes: [
      'Três sementes para plantar antes de sair: mandioca (nível 3, 8 horas, a praga não pega e a geada não para), café (nível 6, 12 horas, vende o dobro se colhido de manhã) e algodão (nível 9, 24 horas, vende o dobro se colhido até 2 horas depois de pronto). Cada uma traz uma receita nova na cozinha (bolo de mandioca e café com leite) e nenhuma aparece nos pedidos de uma hora.',
      'Hora marcada: quando a roça demora para ficar pronta, uma plaquinha mostra a hora da próxima colheita e a hora em que tudo fica pronto.',
      'Aviso no celular: ligue nos Ajustes (ou quando plantar algo demorado) e o celular avisa quando a roça ficar pronta, nunca de madrugada. No iPhone, funciona com o arado adicionado à Tela de Início.',
      'Presente na volta: quem fica umas horas fora às vezes encontra um cesto do vizinho, umas moedas ou uma carta esperando na porteira.',
      'Dias seguidos: as tarefas mostram a semana de visitas e quando vem a próxima carta. Faltar um dia por semana não quebra mais a sequência.',
      'Tarefas do dia: a primeira, abrir a roça, já vem feita. Com as tarefas feitas, a etiqueta mostra o que está quase lá (meta da estação, encomenda ou a próxima estrela).',
      'Quem chega pela primeira vez cai direto na roça, com três alfaces prontas para colher.',
    ],
  },
  {
    version: '0.22.1',
    date: '2026-12-15',
    title: 'Curral maior',
    changes: ['O curral ficou quase duas vezes maior: as vacas têm espaço para pastar sem se amontoar no meio.'],
  },
  {
    version: '0.22.0',
    date: '2026-12-15',
    title: 'Atalhos para plantar e produzir',
    changes: [
      'Nos pedidos e na encomenda do vizinho, o que falta no celeiro tem um botão Plantar: ele pega a semente certa na bandeja e volta para a roça.',
      'O pedido conta o que já está crescendo na horta ("2 na horta"), e a bandeirinha da semente some quando o que você plantou já cobre o pedido.',
      'Moinho e engenho mais diretos: o que dá para fazer fica sempre à vista e um toque em Fazer já põe na primeira vaga livre. Se faltar trigo, milho ou cana no celeiro, o mesmo toque leva para plantar.',
    ],
  },
  {
    version: '0.21.0',
    date: '2026-12-15',
    title: 'Depois do nível 10',
    changes: [
      'Do nível 11 em diante, todo nível dá prêmio: moedas e uma carta (rara a cada 5 níveis). Quem já passou do 10 recebe de uma vez os prêmios dos níveis que já subiu.',
      'Maestria: cada cultura ganha até três estrelas conforme você colhe. Cada estrela faz ela vender 10% a mais; com duas, ela cresce 10% mais rápido; com três, sai dourada o dobro das vezes. As estrelas aparecem na ficha da semente e no caderno.',
      'Moinho (nível 11): trigo vira farinha e milho vira fubá. Engenho (nível 12): cana vira melado e rapadura. Ficam nas obras e cada um faz até três lotes ao mesmo tempo.',
      'Semente nova, a cana (nível 12): depois de cortada, rebrota sozinha no mesmo canteiro.',
      'Cinco receitas novas com o que sai do moinho e do engenho: bolo de fubá, torta de morango, broa de milho, doce de leite e pão de mel.',
      'Encomenda do vizinho (nível 11, nos pedidos): um pedido grande que dura dois dias, com um pouco de tudo. Vá levando aos poucos. Fechando tudo, paga o dobro do que vale e dá uma carta rara.',
      'Exposição da semana (nível 14, no caderno): toda semana uma cultura é pesada na colheita. A gigante pesa muito mais, e as vizinhas, a estação e as estrelas engordam. O recorde da semana ganha fita branca, vermelha ou azul. Com conta, você vê sua posição entre os sítios.',
      'Enfeites nas obras: canteiro de flores, banco no lago, varal, casinha de passarinho, carrinho de mão, caminho de pedras, bandeirinhas, fogueira e cata-vento. Não rendem nada, só deixam o sítio do seu jeito.',
    ],
  },
  {
    version: '0.20.1',
    date: '2026-12-15',
    title: 'Celeiro arrumado',
    changes: ['No celeiro, o "vender" das coisas guardadas para pedido saía para fora do cartão e aparecia uma bolinha vermelha em cima delas. Agora cabe certinho.'],
  },
  {
    version: '0.20.0',
    date: '2026-12-15',
    title: 'Celeiro que guarda para os pedidos',
    changes: [
      'No celeiro, o que os pedidos abertos pedem ganha uma bandeirinha e diz quanto é para o pedido. O vender de cada coisa só leva o que sobra, e o botão de baixo vira "Vender a sobra": vende o resto e deixa guardado o que os pedidos pedem. Quer vender mesmo assim? Tem o link em cada coisa.',
    ],
  },
  {
    version: '0.19.0',
    date: '2026-12-15',
    title: 'Vaca gordinha',
    changes: ['A vaca foi redesenhada de novo: gordinha, de cabeça grande com a cara para a frente, focinho rosa, coleira com sino e pernas grossas que dobram sem emenda. E cada uma procura um canto livre do curral, em vez de se amontoar com as outras.'],
  },
  {
    version: '0.18.0',
    date: '2026-12-15',
    title: 'Vaca nova e botões maiores',
    changes: [
      'Os botões da direita (feira, pedidos, celeiro, cozinha, obras, caderno e ajustes) e as plaquinhas e a tarefa da esquerda ficaram maiores, com ícones mais fáceis de ver e de tocar.',
      'Vaca nova: corpo, pescoço e cabeça redesenhados, pernas com joelho e casco, e um andar de vaca de verdade, pisando um casco de cada vez. Parada, ela pasta, rumina, sacode a orelha e espanta mosca com o rabo.',
    ],
  },
  {
    version: '0.17.1',
    date: '2026-12-15',
    title: 'Aviso de celeiro cheio só quando está cheio',
    changes: ['Quem tem Adubo recebia o aviso "Celeiro cheio: o que não coube foi vendido" ao colher uma planta a mais, mesmo com lugar sobrando. Nada era vendido de verdade: era só o aviso errado, e ele sumiu.'],
  },
  {
    version: '0.17.0',
    date: '2026-12-15',
    title: 'Dá para ver a geada, saber o que comeu a planta e se proteger',
    changes: [
      'Planta não some mais sem explicação. O diário da roça anota tudo o que acontece com as plantas (corvo, praga, geada), com a hora. Quando você perde uma planta, aparece uma plaquinha "perdeu 1 planta · ver por quê"; ele também fica no caderno.',
      'O corvo só vem enquanto você está mexendo no jogo: deixar a tela aberta e sair de perto não custa mais a roça. Enquanto ele está pousado, uma plaquinha conta os segundos, e onde ele comeu ficam penas no canteiro.',
      'A geada agora aparece: o céu esfria, caem flocos, a beirada da tela embranquece e o gelo cobre os canteiros plantados. O jogo avisa quando ela chega e quando passa. Ela só para o crescimento, nunca mata planta.',
      'Cobrir as plantas também aparece: a palha fica nos canteiros até a geada passar e a plaquinha verde "cobertas" mostra quanto falta.',
      'Duas proteções novas nas obras: Joaninhas (parte das pragas nem chega, e a praga demora mais para matar) e Latas no espantalho (os corvos vêm menos e demoram mais para comer).',
      'Tocar numa planta mostra o que a protege: coberta com palha, ou milho do lado (a praga não pega).',
    ],
  },
  {
    version: '0.16.0',
    date: '2026-12-15',
    title: 'Vaca nova e um mundo em volta do sítio',
    changes: [
      'O sítio não acaba mais de repente: a estrada da porteira segue, faz a curva e some entre os morros, e em volta há plantações e pastos dos vizinhos, mata, uma casa e um moinho de vento girando ao longe.',
      'O horizonte ganhou duas fileiras de morros: a de perto, verde, e uma serra atrás, quase sumindo na névoa.',
      'A vaca foi redesenhada: corpo de vaca, pernas com joelho e casco, pescoço, focinho, orelhas, chifres e úbere. Ficou bem maior, o curral cresceu para caber as cinco e elas não entram mais uma na outra.',
      'As galinhas ficaram um pouco menores, no tamanho certo perto da vaca e do galinheiro.',
    ],
  },
  {
    version: '0.15.0',
    date: '2026-12-15',
    title: 'Enxada, corvos e praga que mata',
    changes: [
      'Enxada na ponta da bandeja de sementes: com ela na mão, toque numa planta que ainda está crescendo para arrancar e plantar outra coisa no lugar. Serve para quando a roça está toda de uma cultura e chega um pedido de outra. A planta arrancada se perde e o canteiro já fica arado.',
      'Corvos (do nível 4 em diante): enquanto você joga, de vez em quando um corvo pousa numa planta crescida. Toque nele para espantar e ganhar xp; se ninguém espantar em 20 segundos, ele come a planta.',
      'A praga agora é para valer: aparece mais vezes, pega também a planta pronta esquecida no pé, vem em duas quando a roça é grande e mata a planta se ficar uma hora sem ninguém tirar. A planta morta fica seca no canteiro até você arrancar com um toque.',
      'A plaquinha da praga mostra quanto tempo falta para ela matar, e a dica do canteiro também.',
      'Milho do lado continua protegendo da praga. O espantalho velho, além de segurar a praga, faz os corvos virem metade das vezes.',
    ],
  },
  {
    version: '0.14.0',
    date: '2026-12-14',
    title: 'Seis sementes novas e a bandeja de sementes refeita',
    changes: [
      'Seis sementes novas, cada uma com o seu jeito: rabanete (nível 2, vende mais com vizinhas diferentes), feijão (nível 3, uma em cada quatro colheitas se planta de novo sozinha), trigo (nível 5, três vezes mais chance de colheita dourada), pimenta (nível 7, vale mais quanto mais fica no pé depois de pronta), abacaxi (nível 9, vende mais se não pegou chuva) e uva (nível 10, vende mais nos canteiros da beirada, junto da cerca).',
      'Cinco receitas com elas na cozinha: feijão tropeiro, pão caseiro, molho de pimenta, doce de abacaxi e suco de uva.',
      'Bandeja de sementes nova: pacotinhos menores, para caber mais na tela, e as sementes que ainda não liberaram ficam guardadas num "+N" que abre o caderno. Tocar numa semente abre a ficha dela: quanto custa, por quanto vende, o tempo, o xp e o que ela faz com as vizinhas.',
      'Uma bandeirinha marca a semente que estão pedindo (num pedido, na tarefa do dia ou na meta da estação), e a ficha diz quanto falta. Semente recém-liberada ganha o carimbo "nova" até a primeira colheita.',
      'Tarefas do dia com miniatura e explicação: cada tarefa mostra o desenho do que é para colher ou fazer e uma linha dizendo como. A tarefa de sorte agora se chama "Tire uma colheita gigante ou dourada" e explica que vale qualquer planta: é sorte, não uma cultura certa.',
    ],
  },
  {
    version: '0.13.0',
    date: '2026-12-14',
    title: 'Objetivos, tarefas do dia e colheita em série',
    changes: [
      'Objetivo na tela: uma etiqueta no canto mostra sempre o próximo passo (recolher os ovos, vender no celeiro, usar uma carta, servir um prato, entregar um pedido) e o prêmio. Cumpriu, toque nela para receber. Tocar antes mostra a dica de como se faz.',
      'Tarefas do dia: depois dos 13 objetivos do começo, vêm três tarefas novas todo dia, à meia-noite, cada uma com moedas e xp. Quem recebe as três abre o baú, com moedas e uma carta. Quem já estava no nível 4 ou mais começa direto nas tarefas.',
      'Colheita em série: colher uma atrás da outra sem parar faz o som subir e um contador aparecer. Com 5 ou mais seguidas, a série rende xp de bônus no fim (2 a cada 5). Vale a pena plantar para amadurecer junto e arrastar o dedo pela roça.',
      'Nível novo com festa: uma janela mostra o que o nível liberou (sementes, receitas, obras, cartas) e o que vem no próximo. Agora ela aparece também quando o nível sobe por pedido, prato ou ovos, que antes passavam em silêncio.',
      'Ao voltar, a abertura conta tudo o que está esperando você: canteiros prontos, ovos no ninho, laranjeiras carregadas, pratos, leite, mel e pedidos que já dá para entregar.',
      'Com o jogo aberto em outra aba, o título da aba mostra quantas coisas ficaram prontas.',
    ],
  },
  {
    version: '0.12.0',
    date: '2026-12-14',
    title: 'Obras: melhorias, curral e apiário',
    changes: [
      'Botão novo de obras (o martelo, a partir do nível 2): tudo o que dá para construir e melhorar no sítio fica ali.',
      'Melhorias com 5 níveis cada, cada nível mais caro e mais forte: Regador (as plantas crescem mais rápido), Adubo (chance de colher uma a mais), Trato dos bichos (galinhas, vacas e abelhas produzem mais rápido), Panelas de ferro (pratos mais rápidos e mais caros) e Banca na feira (tudo o que você vende do celeiro paga mais).',
      'Curral (nível 4): vacas pastando num cercado ao lado do terreiro dão leite. Dá para ter até 5.',
      'Apiário (nível 6): colmeias perto do poço, com abelhas voando em volta, dão mel. Também até 5.',
      'Leite e mel vão para o celeiro, entram no mercado da hora e em receitas novas: pudim de leite, mingau de milho, queijo da roça, chá de laranja com mel e bolo de mel.',
      'O celeiro agora amplia até 180 lugares.',
      'O galinheiro mudou do celeiro para as obras. Antes de construir o curral e o apiário, uma placa marca o lugar de cada um.',
    ],
  },
  {
    version: '0.11.0',
    date: '2026-12-14',
    title: 'Celeiro com estoque, mercado da hora e galinheiro',
    changes: [
      'Galinheiro (a partir do nível 3, no celeiro): com ele dá para ter até 10 galinhas. Cada galinha bota no seu ritmo, então mais galinhas dão mais ovos, e o ninho cresce junto.',
      'As galinhas dormem à noite: quando escurece, param de botar e vão dormir. Com galinheiro, sobem a rampa e entram; sem ele, se aninham juntinhas perto do feno. De manhã saem de novo.',
      'A colheita agora vai para o celeiro em vez de virar moeda na hora. Venda quando quiser, uma coisa por vez ou tudo de uma vez, no botão do celeiro aqui do lado. Os bônus (vizinhança, fresquinha, estação, Dia de feira) continuam pagando na hora.',
      'Mercado da hora: o preço de venda muda a cada hora cheia. Em cada hora uma coisa paga o dobro e outra paga a metade, e o celeiro já mostra o que vai pagar o dobro na hora seguinte. Quando você tem guardado o que está em alta, aparece uma bolinha em cima do celeiro.',
      'O celeiro começa com 40 lugares e dá para ampliar. Cheio, o que não couber é vendido.',
      'Pedidos sem "aceitar": junte no celeiro o que pedem e toque em Entregar. Cada pedido vale por um prazo desde que aparece.',
      'A cozinha agora fica na casa, com botão próprio do lado e a bolinha do prato em cima da casa. Ela usa o que está no celeiro: com todos os ingredientes guardados, o prato vai direto para o fogo. O que estava juntando numa panela ou num pedido aceito voltou para o celeiro.',
      'Ajustes de cara nova: som, conta, Novidades e Mandar feedback em linhas fáceis de tocar.',
      'O botão de comprar mais um fogão não sai mais da caixinha.',
      'O aviso que sobe da colheita ("faltam", "no celeiro") voltou a ser um texto pequeno, em vez de uma faixa branca atravessando a roça.',
      'Com o zoom bem longe, as nuvens não tapam mais a roça: a que fica no caminho da vista se encolhe e volta quando você gira a câmera.',
    ],
  },
  {
    version: '0.10.0',
    date: '2026-12-14',
    title: 'Fogão novo à venda',
    changes: [
      'A cozinha começa com um fogão. Dá para comprar o segundo (400 moedas) e o terceiro (1.500) e cozinhar mais pratos ao mesmo tempo. Quem já tinha dois continua com os dois.',
      'Tiramos o feno que parecia um prato na janela do celeiro.',
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-14',
    title: 'Roça mais rápida, ovos, laranjas e cozinha',
    changes: [
      'Tudo cresce bem mais rápido: alface em 15 segundos, cenoura em 45, milho em 2 minutos, tomate em 4. As grandes continuam para quem sai e volta: girassol em 45 minutos, melancia em 2 horas.',
      'As galinhas botam ovos no ninho do terreiro. Quando tem ovo, aparece uma bolinha em cima: toque para recolher. O ninho enche, então volte de vez em quando.',
      'As três laranjeiras do fundo dão laranja a cada 6 minutos.',
      'Cozinha no celeiro (nível 2): dois fogões transformam ovos, laranjas e colheitas em ovos mexidos, suco, bolo de cenoura, pamonha, molho, geleia, doce de abóbora e salada de frutas, que valem bem mais. Escolhida a receita, as próximas colheitas certas vão direto para a panela.',
      'No celular, as janelas grandes (pedidos, caderno, cozinha, novidades) agora rolam com o dedo em vez de ficarem cortadas.',
      'Os acontecimentos ficaram mais frequentes e mais curtos: pode ter praga, geada ou viajante a cada hora, e os pedidos trocam de hora em hora.',
    ],
  },
  {
    version: '0.8.0',
    date: '2026-12-14',
    title: 'Feedback e pedidos mais bem escritos',
    changes: [
      'Dá para mandar feedback de dentro do jogo: Ajustes → Mandar feedback. Quando a gente responder, aparece uma bolinha no botão.',
      'Os pedidos agora falam no plural ("8 alfaces", "3 girassóis") e cada um do quadro é de uma pessoa diferente.',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-14',
    title: 'Vizinhança, pedidos, estações e surpresas na roça',
    changes: [
      'Cada planta agora tem um jeito com as vizinhas: girassol faz as do lado venderem mais, milho espanta a praga, tomate gosta de milho, abóbora quer espaço, cenoura faz quem está do lado crescer mais rápido. Plantas iguais lado a lado também rendem mais. Passe o dedo ou o mouse num canteiro para ver o bônus.',
      'Colheita com sorte: às vezes sai gigante (vale o triplo), dourada (vale cinco vezes) ou cai uma semente e o canteiro já fica plantado de novo. Colhida logo que fica pronta, vem fresquinha e vende 10% a mais.',
      'Quadro de pedidos: a vizinhança encomenda colheitas. Aceite um pedido e as colheitas certas vão direto para ele, e no fim ele paga bem mais (às vezes com uma carta de presente).',
      'Do nível 3 em diante a roça tem acontecimentos: praga (toque na planta para tirar, senão ela passa para a do lado), geada (dá para cobrir as plantas) e um viajante que passa na porteira vendendo carta barata.',
      'Cada semana é uma estação, com uma regra diferente e uma meta. Cumpriu a meta, você escolhe uma entre três ferramentas que ficam no sítio para sempre.',
      'Caderno do sítio: a estação, as ferramentas, o que cada cultura faz com as vizinhas e quantas você já colheu.',
      'Tela de abertura nova enquanto o jogo carrega: um brotinho nasce da terra em vez da tela amarela vazia.',
      'Voltar todo dia dá moedas, e no 3º e no 7º dia seguido vem uma carta de presente. Perdeu um dia? Volta só um degrau.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-14',
    title: 'Galinhas com vida própria',
    changes: [
      'As galinhas ganharam perna que dobra: o pé fica firme no chão a cada passo e a cabeça dá aquele tranquinho de galinha andando.',
      'Paradas, elas bicam o chão de verdade, ciscam a terra para trás, sacodem as penas e se esticam batendo as asas. De vez em quando saem numa corridinha.',
      'O espantalho foi para o canto da frente da roça, bem longe do poço.',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-14',
    title: 'Galinha que anda como galinha',
    changes: [
      'As galinhas agora andam passo a passo, balançam a cabeça, mexem o rabo e de vez em quando sacodem as penas (antes iam pulando).',
      'O espantalho saiu de dentro do poço e ganhou um canto só dele, ao lado da cerca.',
      'A página de Novidades e o email do código de entrada ficaram com a cara nova do jogo.',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-14',
    title: 'Câmera solta e cara de gibi',
    changes: [
      'A câmera ficou livre: dê a volta inteira no sítio, chegue bem perto e desça até quase o chão.',
      'Sombras chapadas, de gibi, no lugar do riscado que se mexia junto com a câmera.',
      'Letras novas: títulos com cara de cartaz de feira e um texto mais redondo, fácil de ler no celular.',
      'As galinhas não atravessam mais o feno nem umas às outras.',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-14',
    title: 'Placas e etiquetas novas',
    changes: [
      'A interface foi redesenhada no mesmo traço da roça: etiquetas de papel com contorno à mão, pacotinhos de semente novos e o nível numa roseta de prêmio de feira.',
      'Sombras mais limpas: no chão viram uma mancha só, e o riscado fica apenas no lado escuro das casas, árvores e plantas.',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-14',
    title: 'O sítio virou desenho',
    changes: [
      'Visual novo, de ilustração feita à mão: contorno de tinta, sombras riscadas, céu amarelo de papel e chão de palha.',
      'Todas as plantas foram redesenhadas: milho com pendão e espigas, tomate na estaca, morango que dá flor antes da fruta, girassol de pétalas dobradas.',
      'Casa com varanda, chaminé e floreiras; celeiro com silo e bandeirinha; lago com vitória-régia e taboas.',
      'Novos moradores: galinhas ciscando perto do celeiro, um espantalho, fardos de feno e um poço.',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-14',
    title: 'O Arado abre a porteira',
    changes: [
      'Are, plante e colha em 25 canteiros. São 8 culturas, da alface (30 segundos) à melancia (8 horas), e elas crescem pelo relógio de verdade, mesmo com o jogo fechado.',
      'Cada colheita dá moedas e xp. Subir de nível libera sementes novas, e as moedas limpam o mato para abrir mais canteiros.',
      'Feira do dia: três cartas novas todo dia à meia-noite, como a Chuva (tudo cresce 2x mais rápido por 3 minutos), o Adubo e o Saco de sementes. As compradas ficam na sua mão até você usar.',
      'O sol anda pelo céu: um dia inteiro da roça dura 12 minutos, com amanhecer, pôr do sol e noite de lua.',
      'Conta opcional: entre com seu email (um código, sem senha) e o sítio fica guardado para jogar no celular e no computador.',
    ],
  },
];
