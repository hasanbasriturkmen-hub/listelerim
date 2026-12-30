// Safari may still hold an older offline copy of the neighbouring app, which would answer for this address too: drop it and load again
navigator.serviceWorker.getRegistrations().then(l=>Promise.all(l.filter(r=>new URL(r.scope).pathname==="/").map(r=>r.unregister()))).then(()=>location.reload());
