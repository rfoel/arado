# Arado

Jogo de fazenda casual em 3D no navegador (gênero "fazendinha": arar, plantar, esperar pelo relógio de verdade,
colher, subir de nível e liberar sementes e terreno). Nome escolhido pelo Rafael em 2026-12-14.
Domínio **arado.cc**, registrado no Route 53 em 2026-12-14 (conta pessoal, perfil `default`, vence em 2027-12-14,
renovação automática desligada); hosted zone `Z02059032M0DTF5VT0N8B`. Compras só com o OK dele.
Responder em **português do Brasil**. Gerenciador de pacotes: **pnpm**.

Irmão do Kaitenmate (`../kaitenmate`), da Retrucada (`../retrucada`) e do Gatobu (`../gatobu`), com o mesmo visual
(cel shading e contorno, `src/toon.ts`, copiado do Gatobu): dá para ler e copiar de lá, mas **nunca altere nada
nessas pastas**.

- Jogo original: nada de nomes, personagens, arte ou telas de jogos de fazenda existentes.
- `src/rules.ts`: regras puras (sem three.js nem DOM, tempo passado de fora). Crescimento pelo `Date.now()`:
  a planta guarda quando foi plantada. `pnpm test` antes de commitar mudança de regra.
- Não mude o `id` de uma cultura nem o formato do save sem migrar (`validar` em `rules.ts`, chave `arado:v1`
  no localStorage).
- `src/models.ts`: modelos com `col()` e `bake` (poucos desenhos por quadro); `src/scene.ts` desenha o save.
- Interface: identidade de pacotinho de semente (kraft, tinta marrom, verde da folha; amarelo só na moeda),
  fontes Lilita One e Nunito. Sem emoji; ícones desenhados. Animações respeitam prefers-reduced-motion.
- Ainda sem servidor, deploy, analytics nem repositório remoto: tudo fica no localStorage.
- Depurar no console: `arado.save`, `arado.adiantar(segundos)`.
