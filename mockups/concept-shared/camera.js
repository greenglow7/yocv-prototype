// The camera every concept clip shares. The phone is framed by a shot { s, top }: s is the scale, top is where the
// phone's top edge sits on the 1080 x 1920 stage. A close shot makes the new feature readable at feed size; when the
// phone runs past the caption area or the bottom edge, a strip of the backdrop fades it out so the text stays clear.
// The stage is fully drawn at t = 0, since the first frame is what a paused post shows.
(function () {
  const W = 1080, PW = 393, PH = 852, LEFT = 196, TOP = 330, RIM = 12;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const P = (t, start, dur) => clamp((t - start) / dur, 0, 1);
  const inOut = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const mix = (a, b, p) => ({ s: a.s + (b.s - a.s) * p, top: a.top + (b.top - a.top) * p });

  // Shots. WIDE shows the whole phone. A top shot keeps the status bar and the Dynamic Island in frame.
  // A bottom shot rests the phone's lower edge near the bottom of the stage.
  const WIDE = { s: 1.78, top: TOP };
  const top = s => ({ s, top: TOP });
  const bottom = s => ({ s, top: 1872 - (PH + RIM) * s });

  let made = false;
  function setup() {
    if (made) return; made = true;
    const stage = $("stage"), bg = getComputedStyle(stage).backgroundImage;
    const css = document.createElement("style");
    css.textContent =
      "#phone{z-index:1}.cam-fade{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0}" +
      "#cam-top{-webkit-mask-image:linear-gradient(#000 0,#000 296px,transparent 400px);mask-image:linear-gradient(#000 0,#000 296px,transparent 400px)}" +
      "#cam-bot{-webkit-mask-image:linear-gradient(transparent 1730px,#000 1850px);mask-image:linear-gradient(transparent 1730px,#000 1850px)}" +
      ".caption,#kicker,#disclaimer{z-index:3}" +
      "#kicker{top:88px;font-size:29px;letter-spacing:4px;color:rgba(255,255,255,.62)}" +
      "#disclaimer{bottom:30px}" +
      "html.still .cam-fade{display:none}";
    document.head.appendChild(css);
    for (const id of ["cam-top", "cam-bot"]) {
      const d = document.createElement("div"); d.id = id; d.className = "cam-fade"; d.style.backgroundImage = bg; stage.appendChild(d);
    }
  }

  // Place the phone for this frame and fade the stage out at the very end, ready to loop.
  function frame(t, D, shot) {
    setup();
    const dx = (W - PW * shot.s) / 2 - LEFT, dy = shot.top - TOP;
    $("phone").style.transform = `translate(${dx}px,${dy}px) scale(${shot.s})`;
    $("cam-top").style.opacity = clamp((TOP - RIM * shot.s - shot.top) / 40 + 0.5, 0, 1);
    $("cam-bot").style.opacity = clamp((shot.top + (PH + RIM) * shot.s - 1880) / 50, 0, 1);
    $("stage").style.opacity = 1 - P(t, D - 0.45, 0.45);
  }

  window.ConceptCamera = { WIDE, top, bottom, mix, inOut, P, frame };
})();
