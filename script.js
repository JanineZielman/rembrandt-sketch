const grid = document.getElementById("grid");
const resetBtn = document.getElementById("resetBtn");
const regenBtn = document.getElementById("regenBtn");
const animateBtn = document.getElementById("animateBtn");
const downloadBtn = document.getElementById("downloadBtn");
const cellColorBtn = document.getElementById("cellColorBtn");
const bgColorBtn = document.getElementById("bgColorBtn");

const cols = 40;
const minSpan = 1;
const maxSpan = 3;
const palette = ["blue", "brown", "pink", "yellow", "green", "red"];
const animationDelayMs = 200;
let cellColorIndex = 0;
let bgColorIndex = palette.indexOf("red");
let isErasing = false;
let animationIntervalId = null;
let isPrinting = false;

function updateScreenRatio() {
  const ratio = window.innerWidth / Math.max(1, window.innerHeight);
  document.documentElement.style.setProperty("--screen-ratio", String(ratio));
}

function updateAnimateButtonLabel() {
  animateBtn.textContent = animationIntervalId ? "Stop" : "Animate";
}

function stopAnimation() {
  if (!animationIntervalId) {
    return;
  }

  window.clearInterval(animationIntervalId);
  animationIntervalId = null;
  updateAnimateButtonLabel();
}

function startAnimation() {
  if (animationIntervalId) {
    return;
  }

  animationIntervalId = window.setInterval(generatePattern, animationDelayMs);
  updateAnimateButtonLabel();
}

function toggleAnimation() {
  if (animationIntervalId) {
    stopAnimation();
    return;
  }

  startAnimation();
}

function printPattern() {
  stopAnimation();
  updateScreenRatio();
  isPrinting = true;
  window.print();
  isPrinting = false;
}

function applyPaletteColors() {
  const rootStyles = window.getComputedStyle(document.documentElement);
  const cellColor = rootStyles
    .getPropertyValue(`--${palette[cellColorIndex]}`)
    .trim();
  const backgroundColor = rootStyles
    .getPropertyValue(`--${palette[bgColorIndex]}`)
    .trim();

  document.documentElement.style.setProperty("--blue", cellColor);
  document.documentElement.style.setProperty("--red", backgroundColor);

  cellColorBtn.textContent = `Cell: ${palette[cellColorIndex]}`;
  bgColorBtn.textContent = `Background: ${palette[bgColorIndex]}`;
}

function cycleCellColor() {
  cellColorIndex = (cellColorIndex + 1) % palette.length;
  applyPaletteColors();
}

function cycleBackgroundColor() {
  bgColorIndex = (bgColorIndex + 1) % palette.length;
  applyPaletteColors();
}

function getGridMetrics() {
  const styles = window.getComputedStyle(grid);
  const columnGap = Number.parseFloat(styles.columnGap) || 0;
  const rowGap = Number.parseFloat(styles.rowGap) || 0;
  const paddingLeft = Number.parseFloat(styles.paddingLeft) || 0;
  const paddingRight = Number.parseFloat(styles.paddingRight) || 0;
  const paddingTop = Number.parseFloat(styles.paddingTop) || 0;
  const paddingBottom = Number.parseFloat(styles.paddingBottom) || 0;

  const availableWidth =
    grid.clientWidth - paddingLeft - paddingRight - columnGap * (cols - 1);
  const cellSize = Math.max(2, availableWidth / cols);

  const availableHeight = grid.clientHeight - paddingTop - paddingBottom;
  const rows = Math.max(
    1,
    Math.floor((availableHeight + rowGap) / (cellSize + rowGap))
  );

  return { cellSize, rows };
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function createRowSpans(totalCols) {
  const spans = [];
  let used = 0;

  while (used < totalCols) {
    const remaining = totalCols - used;
    const span = Math.min(randomInt(minSpan, maxSpan), remaining);
    spans.push(span);
    used += span;
  }

  return spans;
}

function addCell(row, colStart, span, blue = true) {
  const cell = document.createElement("div");
  cell.className = blue ? "cell blue" : "cell";
  cell.style.gridRow = String(row);
  cell.style.gridColumn = `${colStart} / span ${span}`;

  cell.addEventListener("pointerenter", () => {
    if (isErasing && cell.classList.contains("blue")) {
      cell.classList.remove("blue");
    }
  });

  cell.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }

    if (cell.classList.contains("blue")) {
      cell.classList.remove("blue");
    }

    isErasing = true;
  });

  grid.appendChild(cell);
}

function generatePattern() {
  grid.innerHTML = "";
  const { cellSize, rows } = getGridMetrics();
  grid.style.gridAutoRows = `${cellSize}px`;
  document.documentElement.style.setProperty("--rows", String(rows));

  for (let row = 1; row <= rows; row += 1) {
    const spans = createRowSpans(cols);
    let colStart = 1;

    spans.forEach((span, index) => {
      const blue = (index + row) % 2 === 0 || span <= 2;
      addCell(row, colStart, span, blue);
      colStart += span;
    });
  }
}

function resetBlueCells() {
  grid.querySelectorAll(".cell").forEach((cell) => {
    cell.classList.add("blue");
  });
}

document.addEventListener("pointerup", () => {
  isErasing = false;
});

document.addEventListener("pointercancel", () => {
  isErasing = false;
});

resetBtn.addEventListener("click", resetBlueCells);
regenBtn.addEventListener("click", generatePattern);
animateBtn.addEventListener("click", toggleAnimation);
downloadBtn.addEventListener("click", printPattern);
cellColorBtn.addEventListener("click", cycleCellColor);
bgColorBtn.addEventListener("click", cycleBackgroundColor);
window.addEventListener("resize", () => {
  updateScreenRatio();

  if (!isPrinting) {
    generatePattern();
  }
});

window.addEventListener("beforeprint", () => {
  isPrinting = true;
  updateScreenRatio();
});

window.addEventListener("afterprint", () => {
  isPrinting = false;
  generatePattern();
});

updateScreenRatio();
applyPaletteColors();
updateAnimateButtonLabel();
generatePattern();
