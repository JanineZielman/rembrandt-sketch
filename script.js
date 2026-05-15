const grid = document.getElementById("grid");
const resetBtn = document.getElementById("resetBtn");
const regenBtn = document.getElementById("regenBtn");
const animateBtn = document.getElementById("animateBtn");
const rowSweepBtn = document.getElementById("rowSweepBtn");
const downloadBtn = document.getElementById("downloadBtn");
const cellColorBtn = document.getElementById("cellColorBtn");
const bgColorBtn = document.getElementById("bgColorBtn");

const cols = 40;
const minSpan = 1;
const maxSpan = 3;
const palette = ["blue", "brown", "pink", "yellow", "green", "red"];
const animationCycleMs = 460;
const morphDurationMs = 420;
const morphEase = "cubic-bezier(0.22, 0.61, 0.36, 1)";
const postAnimationGapMs = 120;
const rowSweepDelayMs = 58;
const colSweepDelayMs = 14;
let cellColorIndex = 0;
let bgColorIndex = palette.indexOf("red");
let isErasing = false;
let animationCycleTimeoutId = null;
let animationMode = "none";
let isPrinting = false;
let rowCells = new Map();

function updateScreenRatio() {
  const ratio = window.innerWidth / Math.max(1, window.innerHeight);
  document.documentElement.style.setProperty("--screen-ratio", String(ratio));
}

function updateAnimationButtonLabels() {
  animateBtn.textContent = animationMode === "morph" ? "Stop" : "Animate";
  rowSweepBtn.textContent =
    animationMode === "sweep" ? "Stop Sweep" : "Row Sweep";
}

function stopAnimation() {
  window.clearTimeout(animationCycleTimeoutId);
  animationCycleTimeoutId = null;
  animationMode = "none";
  updateAnimationButtonLabels();
}

function runAnimationFrame() {
  if (!animationCycleTimeoutId || animationMode === "none") {
    return;
  }

  const animationRuntimeMs = morphWidthsOnly(animationMode);
  const nextDelayMs = Math.max(
    animationCycleMs,
    animationRuntimeMs + postAnimationGapMs
  );

  animationCycleTimeoutId = window.setTimeout(runAnimationFrame, nextDelayMs);
}

function startAnimation(mode) {
  if (animationCycleTimeoutId && animationMode === mode) {
    return;
  }

  stopAnimation();
  animationMode = mode;

  animationCycleTimeoutId = window.setTimeout(runAnimationFrame, animationCycleMs);
  updateAnimationButtonLabels();
}

function toggleAnimation() {
  if (animationMode === "morph") {
    stopAnimation();
    return;
  }

  startAnimation("morph");
}

function toggleRowSweepAnimation() {
  if (animationMode === "sweep") {
    stopAnimation();
    return;
  }

  startAnimation("sweep");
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

  document.documentElement.style.setProperty("--selected2", cellColor);
  document.documentElement.style.setProperty("--selected1", backgroundColor);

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

function createPattern(rows) {
  const blocks = [];

  for (let row = 1; row <= rows; row += 1) {
    const spans = createRowSpans(cols);
    let colStart = 1;

    spans.forEach((span, index) => {
      const blue = (index + row) % 2 === 0 || span <= 2;
      blocks.push({ row, colStart, span, blue });
      colStart += span;
    });
  }

  return blocks;
}

function createRowSpansWithCount(totalCols, count) {
  const spans = new Array(count).fill(minSpan);
  let remaining = totalCols - count * minSpan;
  const maxExtraPerBlock = maxSpan - minSpan;

  while (remaining > 0) {
    const candidates = [];

    for (let i = 0; i < spans.length; i += 1) {
      if (spans[i] - minSpan < maxExtraPerBlock) {
        candidates.push(i);
      }
    }

    if (candidates.length === 0) {
      break;
    }

    const pickIndex = candidates[randomInt(0, candidates.length - 1)];
    spans[pickIndex] += 1;
    remaining -= 1;
  }

  return spans;
}

function addCell(
  row,
  colStart,
  span,
  blue = true
) {
  const cell = document.createElement("div");

  cell.className = "cell";
  cell.style.gridRow = String(row);
  cell.style.gridColumn = `${colStart} / span ${span}`;
  cell.dataset.row = String(row);
  cell.dataset.span = String(span);
  cell.dataset.colStart = String(colStart);

  if (blue) {
    cell.classList.add("blue");
  }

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
  return cell;
}

function generatePattern() {
  grid.innerHTML = "";
  const { cellSize, rows } = getGridMetrics();
  grid.style.gridAutoRows = `${cellSize}px`;
  document.documentElement.style.setProperty("--rows", String(rows));
  const blocks = createPattern(rows);
  rowCells = new Map();

  blocks.forEach(({ row, colStart, span, blue }) => {
    const cell = addCell(row, colStart, span, blue);
    const list = rowCells.get(row) || [];
    list.push(cell);
    rowCells.set(row, list);
  });
}

function resetBlueCells() {
  grid.querySelectorAll(".cell").forEach((cell) => {
    cell.classList.add("blue");
  });
}

function morphWidthsOnly(mode = "morph") {
  if (!rowCells.size) {
    return morphDurationMs;
  }

  const firstRects = new Map();
  let maxDelayMs = 0;

  grid.querySelectorAll(".cell").forEach((cell) => {
    firstRects.set(cell, cell.getBoundingClientRect());
  });

  rowCells.forEach((cells, row) => {
    if (!cells.length) {
      return;
    }

    const spans = createRowSpansWithCount(cols, cells.length);
    let colStart = 1;

    cells.forEach((cell, index) => {
      const span = spans[index];
      cell.style.gridRow = String(row);
      cell.style.gridColumn = `${colStart} / span ${span}`;
      cell.dataset.colStart = String(colStart);
      cell.dataset.span = String(span);
      colStart += span;
    });
  });

  // Force layout so we can capture target positions for FLIP animation.
  // eslint-disable-next-line no-unused-expressions
  grid.offsetHeight;

  grid.querySelectorAll(".cell").forEach((cell) => {
    const first = firstRects.get(cell);
    const last = cell.getBoundingClientRect();

    if (!first || !last) {
      return;
    }

    const dx = first.left - last.left;
    const dy = first.top - last.top;
    const sx = last.width > 0 ? first.width / last.width : 1;
    const sy = last.height > 0 ? first.height / last.height : 1;
    const changed =
      Math.abs(dx) > 0.2 ||
      Math.abs(dy) > 0.2 ||
      Math.abs(sx - 1) > 0.005 ||
      Math.abs(sy - 1) > 0.005;

    if (!changed) {
      return;
    }

    cell.getAnimations().forEach((animation) => animation.cancel());
    const row = Number.parseInt(cell.dataset.row || "1", 10);
    const colStart = Number.parseInt(cell.dataset.colStart || "1", 10);
    const delayMs =
      mode === "sweep"
        ? (row - 1) * rowSweepDelayMs + (colStart - 1) * colSweepDelayMs
        : 0;

    maxDelayMs = Math.max(maxDelayMs, delayMs);

    cell.animate(
      [
        {
          transformOrigin: "top left",
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
        },
        {
          transformOrigin: "top left",
          transform: "translate(0px, 0px) scale(1, 1)",
        },
      ],
      {
        delay: delayMs,
        duration: morphDurationMs,
        easing: morphEase,
        fill: "both",
      }
    );
  });

  return maxDelayMs + morphDurationMs;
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
rowSweepBtn.addEventListener("click", toggleRowSweepAnimation);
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
updateAnimationButtonLabels();
generatePattern();
