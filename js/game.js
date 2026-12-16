/* =========================================
   1. SELEKSI ELEMEN DOM UTAMA
========================================= */

const GRID_SIZE = 8;

const boardPlayerEl = document.querySelector("#board-player");
const boardBotEl = document.querySelector("#board-bot");

const playerHpEl = document.querySelector("#player-hp");
const botHpEl = document.querySelector("#bot-hp");
const turnStatusEl = document.querySelector("#turn-indicator");

const battleLogEl = document.querySelector("#battle-log");
const resultModalEl = document.querySelector("#result-modal");

/* =========================================
   2. KONFIGURASI ARMADA KAPAL
========================================= */

const FLEET_CONFIG = [
  { name: "Kapal Induk", size: 4 },
  { name: "Kapal Penjelajah", size: 3 },
  { name: "Kapal Perusak", size: 2 },
  { name: "Kapal Selam", size: 2 },
];

/* =========================================
   3. PEMBANGKIT GRID DOM DINAMIS
========================================= */

const renderOceanGrid = (containerEl, owner) => {
  const fragment = document.createDocumentFragment();

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const cell = document.createElement("div");

      cell.classList.add("cell");

      cell.dataset.row = row;
      cell.dataset.col = col;
      cell.dataset.owner = owner;

      fragment.appendChild(cell);
    }
  }

  containerEl.replaceChildren(fragment);
};

/* =========================================
   4. GAME STATE
========================================= */

let state = {};

const createEmptyMatrix = () =>
  Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));

/* =========================================
   5. PENEMPATAN KAPAL SECARA ACAK
========================================= */

const placeShipsRandomly = (matrix, boardEl, revealShips) => {
  FLEET_CONFIG.forEach(({ name, size }) => {
    let placed = false;

    while (!placed) {
      const isHorizontal = Math.random() < 0.5;

      const startRow = Math.floor(Math.random() * GRID_SIZE);
      const startCol = Math.floor(Math.random() * GRID_SIZE);

      const coords = [];

      for (let i = 0; i < size; i++) {
        const r = isHorizontal ? startRow : startRow + i;
        const c = isHorizontal ? startCol + i : startCol;

        if (r < GRID_SIZE && c < GRID_SIZE && matrix[r][c] === null) {
          coords.push({ r, c });
        }
      }

      if (coords.length === size) {
        coords.forEach(({ r, c }) => {
          matrix[r][c] = {
            shipName: name,
            hit: false,
          };

          if (revealShips) {
            const targetCell = boardEl.querySelector(
              `[data-row="${r}"][data-col="${c}"]`,
            );

            const shipImg = document.createElement("img");

            shipImg.src = "assets/images/ship-player.png";
            shipImg.alt = name;

            targetCell.appendChild(shipImg);
          }
        });

        placed = true;
      }
    }
  });
};

/* =========================================
   6. FUNGSI LOG PERTEMPURAN
========================================= */

const addBattleLog = (message) => {
  const logItem = document.createElement("li");

  logItem.textContent = message;

  battleLogEl.prepend(logItem);
};

/* =========================================
   7. EFEK VISUAL TEMBAKAN
========================================= */

const showBattleEffect = (cellElement, effectType) => {
  const effectImg = document.createElement("img");

  effectImg.src = `assets/images/${effectType}.png`;
  effectImg.alt = effectType === "explosion" ? "HIT" : "MISS";
  effectImg.classList.add("battle-effect");

  cellElement.appendChild(effectImg);
};

/* =========================================
   8. STATISTIK AKURASI REAL-TIME
========================================= */

const updateAccuracyStats = () => {
  const total = state.totalShots;
  const hits = state.totalHits;
  const misses = state.totalMisses;

  const accuracy = total > 0 ? ((hits / total) * 100).toFixed(1) : 0;

  document.querySelector("#total-shots").textContent = total;
  document.querySelector("#total-hits").textContent = hits;
  document.querySelector("#total-misses").textContent = misses;
  document.querySelector("#accuracy-rate").textContent = `${accuracy}%`;
};

/* =========================================
   9. MENGHITUNG SISA PETAK KAPAL
========================================= */

const countRemainingShips = (matrix) => {
  let remaining = 0;

  matrix.forEach((row) => {
    row.forEach((cell) => {
      if (cell !== null && !cell.hit) {
        remaining++;
      }
    });
  });

  return remaining;
};

/* =========================================
   10. MEMERIKSA HASIL PERTEMPURAN
========================================= */

const checkGameOver = () => {
  const playerHP = countRemainingShips(state.playerMatrix);
  const botHP = countRemainingShips(state.botMatrix);

  playerHpEl.textContent = playerHP;
  botHpEl.textContent = botHP;

  if (botHP === 0) {
    endGame(true);
    return true;
  }

  if (playerHP === 0) {
    endGame(false);
    return true;
  }

  return false;
};

/* =========================================
   11. MODAL HASIL PERMAINAN
========================================= */

const endGame = (playerWon) => {
  state.gameOver = true;

  const modalTitle = document.querySelector("#modal-title");
  const modalMessage = document.querySelector("#modal-message");

  if (playerWon) {
    modalTitle.textContent = "ANDA MENANG!";

    modalMessage.textContent =
      "Seluruh kapal Bot berhasil dihancurkan. Selamat!";
  } else {
    modalTitle.textContent = "ANDA KALAH!";

    modalMessage.textContent =
      "Seluruh kapal Anda telah dihancurkan. Coba lagi!";
  }

  turnStatusEl.textContent = "Pertempuran Selesai!";

  resultModalEl.classList.remove("hidden");
};

/* =========================================
   12. INISIALISASI PERMAINAN
========================================= */

const initializeGame = () => {
  // Membuat ulang kedua papan
  renderOceanGrid(boardPlayerEl, "player");
  renderOceanGrid(boardBotEl, "bot");

  // Membuat matriks permainan
  state.playerMatrix = createEmptyMatrix();
  state.botMatrix = createEmptyMatrix();

  // Menyimpan riwayat tembakan
  state.playerShots = createEmptyMatrix();
  state.botShots = createEmptyMatrix();

  // Mengatur giliran permainan
  state.turn = "player";
  state.gameOver = false;

  // Mengatur ulang statistik
  state.totalShots = 0;
  state.totalHits = 0;
  state.totalMisses = 0;

  // Mengatur ulang tampilan HP
  playerHpEl.textContent = "11";
  botHpEl.textContent = "11";

  // Mengatur ulang statistik pada HTML
  updateAccuracyStats();

  // Mengosongkan log
  battleLogEl.replaceChildren();

  // Menyembunyikan modal hasil
  resultModalEl.classList.add("hidden");

  // Menempatkan kapal pemain
  placeShipsRandomly(state.playerMatrix, boardPlayerEl, true);

  // Menempatkan kapal Bot
  placeShipsRandomly(state.botMatrix, boardBotEl, false);

  // Menampilkan informasi awal
  addBattleLog("Permainan dimulai! Silakan tembak radar musuh.");

  turnStatusEl.textContent = "Giliran Anda: Klik Radar Musuh!";
};

/* =========================================
   13. TEMBAKAN PEMAIN
========================================= */

const playerShoot = (row, col, cellElement) => {
  if (state.turn !== "player" || state.gameOver) {
    return;
  }

  // Mencegah tembakan berulang
  if (state.playerShots[row][col]) {
    addBattleLog("Petak tersebut sudah pernah ditembak!");
    return;
  }

  // Menandai koordinat sudah ditembak
  state.playerShots[row][col] = true;

  // Menghitung total tembakan
  state.totalShots++;

  const target = state.botMatrix[row][col];

  if (target !== null) {
    // Jika tembakan mengenai kapal
    target.hit = true;

    state.totalHits++;

    cellElement.classList.add("cell-hit");
    showBattleEffect(cellElement, "explosion");

    addBattleLog(`HIT! Anda mengenai kapal musuh di (${row + 1}, ${col + 1}).`);
  } else {
    // Jika tembakan meleset
    state.totalMisses++;

    cellElement.classList.add("cell-miss");
    showBattleEffect(cellElement, "splash");

    addBattleLog(`MISS! Tembakan Anda meleset di (${row + 1}, ${col + 1}).`);
  }

  // Memperbarui statistik
  updateAccuracyStats();

  // Memeriksa kemenangan
  if (checkGameOver()) return;

  // Mengganti giliran ke Bot
  state.turn = "bot";

  turnStatusEl.textContent = "Giliran Bot AI...";

  // Memberikan jeda sebelum Bot menembak
  setTimeout(botShoot, 700);
};

/* =========================================
   14. GILIRAN TEMBAKAN BOT AI
========================================= */

const botShoot = () => {
  if (state.gameOver) return;

  // Mengumpulkan koordinat yang belum ditembak
  const availableCells = [];

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (!state.botShots[row][col]) {
        availableCells.push({ row, col });
      }
    }
  }

  // Memilih koordinat secara acak
  if (availableCells.length === 0) return;

  const randomIndex = Math.floor(Math.random() * availableCells.length);

  const { row, col } = availableCells[randomIndex];

  // Menandai koordinat sudah ditembak
  state.botShots[row][col] = true;

  const target = state.playerMatrix[row][col];

  const playerCell = boardPlayerEl.querySelector(
    `[data-row="${row}"][data-col="${col}"]`,
  );

  if (target !== null) {
    // Jika Bot mengenai kapal pemain
    target.hit = true;

    playerCell.classList.add("cell-hit");
    showBattleEffect(playerCell, "explosion");

    addBattleLog(
      `BOT HIT! Kapal Anda terkena tembakan di (${row + 1}, ${col + 1}).`,
    );
  } else {
    // Jika Bot meleset
    playerCell.classList.add("cell-miss");
    showBattleEffect(playerCell, "splash");

    addBattleLog(`BOT MISS! Tembakan Bot meleset di (${row + 1}, ${col + 1}).`);
  }

  // Memeriksa kondisi permainan
  if (checkGameOver()) return;

  // Mengembalikan giliran kepada pemain
  state.turn = "player";

  turnStatusEl.textContent = "Giliran Anda: Klik Radar Musuh!";
};

/* =========================================
   15. EVENT DELEGATION
========================================= */

boardBotEl.addEventListener("click", (event) => {
  const cell = event.target.closest(".cell");

  // Memastikan elemen yang diklik adalah petak Radar
  if (!cell || !boardBotEl.contains(cell)) {
    return;
  }

  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);

  playerShoot(row, col, cell);
});

/* =========================================
   16. TOMBOL MULAI ULANG
========================================= */

const resetButton = document.querySelector("#btn-reset");
const playAgainButton = document.querySelector("#btn-play-again");

resetButton.addEventListener("click", initializeGame);

playAgainButton.addEventListener("click", initializeGame);

/* =========================================
   17. MEMULAI PERMAINAN
========================================= */

initializeGame();