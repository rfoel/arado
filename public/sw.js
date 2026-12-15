// Service worker do arado: só os avisos no celular (push). Não guarda nada em cache.
// O servidor manda { titulo, corpo } (server/app.ts, mandarAvisos); src/avisos.ts inscreve o navegador.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let a = { titulo: 'arado', corpo: 'Tem coisa pronta na roça.' };
  try {
    a = { ...a, ...e.data.json() };
  } catch {}
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      // com o jogo aberto na tela, o aviso não precisa aparecer
      if (janelas.some((j) => j.visibilityState === 'visible')) return;
      return self.registration.showNotification(a.titulo, { body: a.corpo, icon: '/apple-touch-icon.png', tag: 'roca', renotify: true, data: { url: '/?de=aviso' } });
    }),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      for (const j of janelas) if ('focus' in j) return j.focus();
      return self.clients.openWindow(e.notification.data?.url ?? '/');
    }),
  );
});
