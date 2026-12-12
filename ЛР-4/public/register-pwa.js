if ('serviceWorker' in navigator && isSecureContext) {
  const workers = navigator.serviceWorker;
  const previous = workers.controller;
  let reloading = false;

  workers.addEventListener('controllerchange', () => {
    if (!previous || reloading || workers.controller === previous) return;
    reloading = true;
    location.reload();
  });

  workers.register('/sw.js', { updateViaCache: 'none' }).then(registration => {
    let checked = 0;
    const update = () => {
      if (!navigator.onLine || Date.now() - checked < 60_000) return;
      checked = Date.now();
      void registration.update().catch(() => undefined);
    };
    update();
    window.addEventListener('online', update);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) update();
    });
  }).catch(error => console.error(error));
}
