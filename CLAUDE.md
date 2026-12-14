# Sitiozim

Jogo de fazenda casual em 3D no navegador (gênero "fazendinha": arar, plantar, esperar pelo relógio de verdade,
colher, subir de nível e liberar sementes e terreno). Nome provisório; sitiozim.com estava livre em 2026-12-14.
Responder em **português do Brasil**. Gerenciador de pacotes: **pnpm**.

Irmão do Kaitenmate (`../kaitenmate`), da Retrucada (`../retrucada`) e do Gatobu (`../gatobu`), com o mesmo visual
(cel shading e contorno, `src/toon.ts`, copiado do Gatobu): dá para ler e copiar de lá, mas **nunca altere nada
nessas pastas**.

- Jogo original: nada de nomes, personagens, arte ou telas de jogos de fazenda existentes.
- `src/rules.ts`: regras puras (sem three.js nem DOM, tempo passado de fora). Crescimento pelo `Date.now()`:
  a planta guarda quando foi plantada. `pnpm test` antes de commitar mudança de regra.
- Não mude o `id` de uma cultura nem o formato do save sem migrar (`validar` em `rules.ts`, chave `sitiozim:v1`
  no localStorage).
- `src/models.ts`: modelos com `col()` e `bake` (poucos desenhos por quadro); `src/scene.ts` desenha o save.
- Interface: identidade de pacotinho de semente (kraft, tinta marrom, verde da folha; amarelo só na moeda),
  fontes Lilita One e Nunito. Sem emoji; ícones desenhados. Animações respeitam prefers-reduced-motion.
- Ainda sem servidor, deploy, analytics nem repositório remoto: tudo fica no localStorage.
- Depurar no console: `sitiozim.save`, `sitiozim.adiantar(segundos)`.
