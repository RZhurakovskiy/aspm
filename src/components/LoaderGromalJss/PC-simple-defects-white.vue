<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 600 110"
    width="336"
    height="48"
  >
    <g id="logo-mark">
      <path
        class="base-color"
        d="M 0 0 H 90 V 100 H 66 V 24 H 24 V 100 H 0 Z"
      />
      <path class="accent-color" d="M 120 0 H 155 L 125 50 H 90 Z" />
      <path class="base-color" d="M 90 50 H 125 L 155 100 H 120 Z" />
    </g>

    <g id="logo-text">
      <text class="logo-text" x="160" y="44">ПРОСТОИ</text>
      <text class="logo-text" x="160" y="98">И ДЕФЕКТЫ</text>
    </g>

    <g id="logo-chevron">
      <path class="base-color" d="M 510 0 H 545 L 575 50 H 540 Z" />
      <path class="accent-color" d="M 540 50 H 575 L 545 100 H 510 Z" />
    </g>
  </svg>
</template>

<style scoped>
.base-color {
  fill: #ffffff;
}
.accent-color {
  fill: #8eb187;
}
.logo-text {
  fill: #ffffff;
  font-family: "Arial Black", Impact, sans-serif;
  font-weight: 900;
  font-size: 48px;
  letter-spacing: 0px;
}
</style>
