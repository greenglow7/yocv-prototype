// Shared stage logic for the Apple concept videos. Every visual state is a pure function of t (seconds),
// so frames can be rendered out of order. A scene page calls Concept.run({ duration, captions, hold, tap, render }).
(function () {
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const P = (t, start, dur) => clamp((t - start) / dur, 0, 1);
  const outCubic = p => 1 - Math.pow(1 - p, 3);
  const back = p => { const s = 1.4; p -= 1; return p * p * ((s + 1) * p + s) + 1; };
  const lerp = (a, b, p) => a + (b - a) * p;

  // The beats every clip in the series shares.
  // The hold comes early because the new thing is on screen from the first frame; the card then stays up long enough to read.
  const T = { DOWN: 2.6, POP: 2.95, LIFT: 3.7, TAP: 7.3, CLOSE: 7.65, DONE: 7.8 };

  // Status bar and home indicator, the same on every screen.
  function chrome(time, opts) {
    const o = opts || {};
    const s = $("screen");
    s.insertAdjacentHTML("beforeend",
      `<div id="island"></div><div id="status-time">${time}</div>
       <svg id="status-right" width="80" height="16" viewBox="290 20 80 16">
        <rect x="294" y="31" width="3.5" height="4" rx="1" fill="#fff"/><rect x="299" y="29" width="3.5" height="6" rx="1" fill="#fff"/><rect x="304" y="27" width="3.5" height="8" rx="1" fill="#fff"/><rect x="309" y="25" width="3.5" height="10" rx="1" fill="#fff"/>
        <text x="318" y="35" font-size="12" font-weight="600" fill="#fff" font-family="-apple-system, system-ui">5G</text>
        <rect x="340" y="23" width="25" height="12.5" rx="4" stroke="#fff" stroke-opacity="0.35" stroke-width="1" fill="none"/><rect x="341.5" y="24.5" width="22" height="9.5" rx="2.5" fill="#fff"/><rect x="366" y="27" width="1.5" height="4.5" rx="0.75" fill="#fff" fill-opacity="0.4"/>
       </svg>` + (o.home === false ? "" : `<div id="home"></div>`));
  }

  // Shared hold-then-tap state: press on the target, the card springs out and stays, a tap on its button, the card closes.
  function beats(t) {
    const press1 = outCubic(P(t, T.DOWN, 0.25)) * (1 - outCubic(P(t, T.LIFT, 0.25)));
    const press2 = outCubic(P(t, T.TAP, 0.16)) * (1 - outCubic(P(t, T.TAP + 0.3, 0.2)));
    const close = outCubic(P(t, T.CLOSE, 0.25));
    const open = Math.min(outCubic(P(t, T.POP, 0.3)), 1 - close);       // 0..1, how present the card is
    const cardOpacity = Math.min(1, P(t, T.POP, 0.2) * 3) * (1 - close);
    const cardScale = (0.9 + 0.1 * back(P(t, T.POP, 0.45))) * (1 - 0.05 * close);
    const lifted = Math.max(press1, open);                               // the held element stays lifted while the card is up
    const done = outCubic(P(t, T.DONE, 0.45));                           // the result settling in
    return { press1, press2, close, open, cardOpacity, cardScale, lifted, done };
  }

  function run(scene) {
    const q = new URLSearchParams(location.search);
    if (q.has("still")) document.documentElement.classList.add("still");
    const D = scene.duration || 12.5;
    // the first caption is already up at t = 0: the first frame is the poster a paused post shows
    const caps = scene.captions || [["cap1", -1, 2.7], ["cap2", 2.9, 7.6], ["cap3", 8.0, D - 0.4]];
    // camera: a readable shot from the start, closer while the card is up, easing back out before the end
    const Cam = window.ConceptCamera, zoomTo = scene.zoom || 2.3;
    const from = scene.anchor === "bottom" || scene.start === "wide" ? Cam.WIDE : Cam.top(zoomTo - 0.25);
    const to = scene.anchor === "bottom" ? Cam.bottom(zoomTo) : Cam.top(zoomTo);
    if (scene.title) $("stage").insertAdjacentHTML("afterbegin", `<div id="kicker">${scene.title}</div>`);
    const touch = $("touch"), card = $("card");
    function seek(t) {
      t = ((t % D) + D) % D;
      const close = Cam.inOut(P(t, T.DOWN - 0.35, 1.1)) * (1 - Cam.inOut(P(t, D - 3.7, 2.6)));
      Cam.frame(t, D, Cam.mix(from, to, close));
      for (const [id, s, e] of caps) {
        const pin = outCubic(P(t, s, 0.45));
        const el = $(id); el.style.opacity = Math.min(pin, 1 - P(t, e - 0.35, 0.35)); el.style.transform = `translateY(${(1 - pin) * 14}px)`;
      }
      const b = beats(t);
      // one finger: first on the hold target, later on the card's button
      const second = t >= T.TAP - 0.15;
      const [x, y] = second ? scene.tap : scene.hold;
      // a scene whose first touch is a tap, not a hold, sets firstTap
      const quick = outCubic(P(t, T.DOWN, 0.16)) * (1 - outCubic(P(t, T.DOWN + 0.3, 0.2)));
      const press = second ? b.press2 : (scene.firstTap ? quick : b.press1);
      touch.style.left = (x - 32) + "px"; touch.style.top = (y - 32) + "px";
      touch.style.opacity = 0.9 * press; touch.style.transform = `scale(${0.6 + 0.4 * press})`;
      card.style.opacity = b.cardOpacity; card.style.transform = `scale(${b.cardScale})`;
      scene.render(t, b);
      return t;
    }
    window.seek = seek; window.DURATION = D;
    if (q.has("t")) seek(parseFloat(q.get("t")));
    else { const t0 = performance.now(); (function loop() { seek((performance.now() - t0) / 1000); requestAnimationFrame(loop); })(); }
  }

  window.Concept = { $, clamp, P, outCubic, back, lerp, T, chrome, beats, run };
})();
