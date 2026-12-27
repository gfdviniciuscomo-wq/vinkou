// O endereço era do Kart Turbo 3D. Quem jogou o kart ainda tem partes dele guardadas: isto limpa e se desliga.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('kt3d')).map(n => caches.delete(n)))).then(() => self.registration.unregister())));
