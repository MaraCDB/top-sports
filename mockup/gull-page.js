const canvas = document.getElementById("gull");
const pen = canvas.getContext("2d");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const DISC_DROP = 26;
const SCENES = [
  { x: 0.5, y: 0.28, size: 2.6 },
  { x: 0.5, y: 0.6, size: 2.6, isCarrying: true },
  { x: 0.3, y: 0.88, size: 1 },
  { x: 0.7, y: 0.88, size: 1, isCarrying: true }
];

function draw(milliseconds) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const flap = calm.matches ? 0.5 : Math.sin(milliseconds / 1000 * 9);
  canvas.width = width * devicePixelRatio;
  canvas.height = height * devicePixelRatio;
  SCENES.forEach(({ x, y, size, isCarrying = false }) => {
    const scale = size * Math.min(1, height / 560) * devicePixelRatio;
    pen.setTransform(scale, 0, 0, scale, x * canvas.width, y * canvas.height);
    drawFlyingGull(pen, 0, 0, { flap, isCarrying });
    if (isCarrying) drawFlyingDisc(pen, 0, DISC_DROP, 0);
  });
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
