<template>
  <div class="wave-background">
    <svg
      ref="svg"
      class="wave-background__svg"
      preserveAspectRatio="none"
    ></svg>
    <div class="wave-background__vignette"></div>
  </div>
</template>

<script>
var NS = "http://www.w3.org/2000/svg";

export default {
  name: "WaveBackground",

  props: {
    // Множитель скорости волн (1 — по умолчанию, как согласовано)
    speedFactor: { type: Number, default: 1 },
    // Наклон лучей в градусах
    angle: { type: Number, default: -32 },
    // Кол-во точек кривой (плавность)
    points: { type: Number, default: 140 },
    // Описание лучей; можно переопределить снаружи
    rays: {
      type: Array,
      default: function () {
        return [
          // верхне-правый пучок (3 луча)
          {
            off: -360,
            glow: 55,
            core: 12,
            amp: 42,
            freq: 0.7,
            speed: 0.00049,
            phase: 0.4,
            op: 0.75,
          },
          {
            off: -245,
            glow: 95,
            core: 26,
            amp: 55,
            freq: 0.6,
            speed: 0.00038,
            phase: 2.6,
            op: 1.0,
          },
          {
            off: -135,
            glow: 36,
            core: 7,
            amp: 38,
            freq: 0.9,
            speed: 0.00065,
            phase: 4.8,
            op: 0.55,
          },
          // нижне-левый пучок (2 луча); между ними тёмная зона под карточку
          {
            off: 285,
            glow: 105,
            core: 28,
            amp: 60,
            freq: 0.55,
            speed: 0.00032,
            phase: 1.5,
            op: 1.0,
          },
          {
            off: 430,
            glow: 50,
            core: 10,
            amp: 45,
            freq: 0.8,
            speed: 0.00054,
            phase: 3.7,
            op: 0.65,
          },
        ];
      },
    },
  },

  data: function () {
    return {
      rafId: null,
      resizeTimer: null,
      reducedMotion: false,
    };
  },

  mounted: function () {
    this._w = 0;
    this._h = 0;
    this._diag = 0;
    this._rayEls = [];

    this.reducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.build();

    if (this.reducedMotion) {
      // один статичный кадр без анимации
      this.renderFrame(0);
    } else {
      this.start();
    }

    window.addEventListener("resize", this.onResize);
  },

  beforeDestroy: function () {
    this.stop();
    clearTimeout(this.resizeTimer);
    window.removeEventListener("resize", this.onResize);
  },

  methods: {
    start: function () {
      var self = this;
      var loop = function (now) {
        self.renderFrame(now);
        // self.rafId = window.requestAnimationFrame(loop);
      };
      this.rafId = window.requestAnimationFrame(loop);
    },
    stop: function () {
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    },
    onResize: function () {
      var self = this;
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(function () {
        self.build();
        if (self.reducedMotion) self.renderFrame(0);
      }, 150);
    },
    build: function () {
      var svg = this.$refs.svg;
      if (!svg) return;
      this._w = window.innerWidth;
      this._h = window.innerHeight;
      this._diag = Math.sqrt(this._w * this._w + this._h * this._h);
      svg.setAttribute("viewBox", "0 0 " + this._w + " " + this._h);
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      this._rayEls = [];
      var defs = document.createElementNS(NS, "defs");
      defs.innerHTML =
        '<filter id="wbGlow" x="-60%" y="-60%" width="220%" height="220%">' +
        '<feGaussianBlur stdDeviation="18"/>' +
        "</filter>" +
        '<filter id="wbCore" x="-40%" y="-40%" width="180%" height="180%">' +
        '<feGaussianBlur stdDeviation="2.2"/>' +
        "</filter>";
      svg.appendChild(defs);
      var gRoot = document.createElementNS(NS, "g");
      gRoot.setAttribute(
        "transform",
        "rotate(" + this.angle + " " + this._w / 2 + " " + this._h / 2 + ")",
      );
      svg.appendChild(gRoot);
      var gGlow = document.createElementNS(NS, "g");
      gGlow.setAttribute("filter", "url(#wbGlow)");
      var gCore = document.createElementNS(NS, "g");
      gCore.setAttribute("filter", "url(#wbCore)");
      gRoot.appendChild(gGlow);
      gRoot.appendChild(gCore);
      var self = this;
      this.rays.forEach(function (r) {
        var glow = document.createElementNS(NS, "path");
        glow.setAttribute("fill", "none");
        glow.setAttribute("stroke", "#79b32c");
        glow.setAttribute("stroke-width", r.glow);
        glow.setAttribute("stroke-opacity", (0.55 * r.op).toFixed(2));
        glow.setAttribute("stroke-linecap", "round");
        gGlow.appendChild(glow);
        var mid = document.createElementNS(NS, "path");
        mid.setAttribute("fill", "none");
        mid.setAttribute("stroke", "#c7ef67");
        mid.setAttribute("stroke-width", Math.max(2, r.core * 2.2));
        mid.setAttribute("stroke-opacity", (0.5 * r.op).toFixed(2));
        mid.setAttribute("stroke-linecap", "round");
        gGlow.appendChild(mid);
        var core = document.createElementNS(NS, "path");
        core.setAttribute("fill", "none");
        core.setAttribute("stroke", "#eeffc0");
        core.setAttribute("stroke-width", r.core);
        core.setAttribute("stroke-opacity", (0.95 * r.op).toFixed(2));
        core.setAttribute("stroke-linecap", "round");
        gCore.appendChild(core);
        self._rayEls.push({ def: r, els: [glow, mid, core] });
      });
    },
    renderFrame: function (now) {
      var W = this._w;
      var H = this._h;
      var cx = W / 2;
      var cy = H / 2;
      var x0 = cx - this._diag * 0.75;
      var x1 = cx + this._diag * 0.75;
      var POINTS = this.points;
      var t = now * this.speedFactor;
      for (var i = 0; i < this._rayEls.length; i++) {
        var r = this._rayEls[i].def;
        var ph = t * r.speed + r.phase;
        var d = "";
        for (var k = 0; k <= POINTS; k++) {
          var nt = k / POINTS;
          var x = x0 + (x1 - x0) * nt;
          var y =
            cy +
            r.off +
            r.amp * Math.sin(nt * Math.PI * 2 * r.freq + ph) +
            r.amp * 0.4 * Math.sin(nt * Math.PI * 2 * r.freq * 2.3 - ph * 1.6);
          d += (k === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1);
        }
        var els = this._rayEls[i].els;
        els[0].setAttribute("d", d);
        els[1].setAttribute("d", d);
        els[2].setAttribute("d", d);
      }
    },
  },
};
</script>

<style scoped>
.wave-background {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: linear-gradient(120deg, #04070a 0%, #0a1409 55%, #050807 100%);
}
.wave-background__svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.wave-background__vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(
      ellipse at 18% 28%,
      rgba(4, 7, 6, 0.9) 0%,
      rgba(4, 7, 6, 0.5) 32%,
      transparent 60%
    ),
    radial-gradient(
      ellipse at 50% 50%,
      transparent 55%,
      rgba(4, 7, 6, 0.5) 100%
    );
  pointer-events: none;
}
</style>
