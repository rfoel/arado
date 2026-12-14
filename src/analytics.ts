// Eventos de uso no Pegada (pegada.dev, analytics sem cookies). O script só entra com o id do site em
// VITE_PEGADA_SITE (vem do sst.config.ts no deploy); sem ele (dev), track não faz nada.
// Nada de dado pessoal nas props: nem email.
type Prop = string | number | boolean;

declare global {
  interface Window {
    pegada?: { track(name: string, props?: Record<string, Prop>): void };
  }
}

const SITE = import.meta.env.VITE_PEGADA_SITE as string | undefined;

/** Põe o script do Pegada na página (visitas e eventos). */
export function iniciarAnalytics() {
  if (!SITE) return;
  const s = document.createElement('script');
  s.defer = true;
  s.src = 'https://pegada.dev/p.js';
  s.dataset.site = SITE;
  s.setAttribute('data-heatmap', '');
  document.head.appendChild(s);
}

/** Manda um evento; sem o script (bloqueador, offline, dev) não faz nada. */
export function track(name: string, props?: Record<string, Prop | null | undefined>) {
  try {
    const clean: Record<string, Prop> = {};
    for (const [k, v] of Object.entries(props ?? {})) if (v !== null && v !== undefined) clean[k] = v;
    window.pegada?.track(name, clean);
  } catch {
    // analytics nunca atrapalha o jogo
  }
}
