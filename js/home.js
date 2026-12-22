/* Startseite: Hero-Video, Fotostreifen, Drehung der Mixes */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  const video = document.getElementById('heroVideo');
  const toggle = document.getElementById('motionToggle');
  const track = document.getElementById('pstripTrack');

  // Streifen verdoppeln, damit er nahtlos läuft
  if (track && !reduce) {
    [...track.children].forEach(c => {
      const d = c.cloneNode(true);
      d.setAttribute('aria-hidden', 'true');
      d.querySelector('img').alt = '';
      track.appendChild(d);
    });
  }

  // Video passend zum Gerät laden. Bei "Bewegung reduzieren" oder Datensparmodus bleibt das Standbild.
  let paused = false;
  if (video && !reduce && !saveData) {
    video.src = matchMedia('(max-width: 860px)').matches ? video.dataset.mobile : video.dataset.desktop;
    video.addEventListener('playing', () => video.classList.add('is-on'), { once: true });
    const play = () => { const p = video.play(); if (p) p.catch(() => {}); };
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !paused) play(); else video.pause(); }).observe(video);
  } else if (toggle) {
    toggle.hidden = true;
  }
  if (toggle) toggle.addEventListener('click', () => {
    paused = !paused;
    document.body.classList.toggle('motion-off', paused);
    toggle.textContent = paused ? 'Abspielen' : 'Pause';
    if (paused) video.pause(); else video.play().catch(() => {});
  });

  // Produktfotos drehen sich leicht beim Scrollen
  const discs = document.querySelectorAll('.stage-disc img');
  if (discs.length && !reduce) {
    let queued = false;
    addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        discs.forEach(i => {
          const r = i.parentElement.getBoundingClientRect();
          if (r.bottom > 0 && r.top < innerHeight) i.style.setProperty('--rot', (-8 + scrollY / 90 % 360).toFixed(2) + 'deg');
        });
      });
    }, { passive: true });
  }
})();
