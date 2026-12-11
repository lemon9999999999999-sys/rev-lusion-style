(function () {
  const num = document.getElementById("loaderNum");
  const bar = document.getElementById("loaderBar");
  const loader = document.getElementById("loader");
  const imgs = Array.prototype.slice.call(document.images);
  let loaded = 0, shown = 0, finished = false;
  const total = imgs.length + 1;

  function bump() { loaded++; }
  imgs.forEach(function (im) {
    if (im.complete) bump();
    else { im.addEventListener("load", bump); im.addEventListener("error", bump); }
  });
  window.addEventListener("load", bump);

  const t0 = performance.now();
  document.body.classList.add("lock");
  (function tick() {
    const timeK = Math.min((performance.now() - t0) / 1600, 1);
    const target = Math.min(loaded / total, timeK) * 100;
    shown += (target - shown) * 0.12;
    if (target >= 99.5) shown = 100;
    num.textContent = Math.round(shown);
    bar.style.width = shown + "%";
    if (shown >= 99.9 && !finished) { finished = true; return done(); }
    requestAnimationFrame(tick);
  })();

  function done() {
    setTimeout(function () {
      loader.classList.add("done");
      document.body.classList.remove("lock");
      setTimeout(function () { document.body.classList.add("ready"); }, 350);
    }, 250);
  }
  // safety: never trap the user
  setTimeout(function () {
    if (!finished) { finished = true; done(); }
  }, 7000);
})();
