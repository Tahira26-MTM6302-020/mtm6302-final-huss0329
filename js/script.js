// ===== Settings (assumptions pending client confirmation: see Section 8) =====
const PACK_PRICE = 5;
const MAX_PACKS = 5;
const MAX_MONEY = 100;
const STORAGE_KEY = "gsea-v1";

// ===== Data: an array of objects. Put each picture in /images with this file name =====
const CREATURES = [
  { id: "charmander", name: "Charmander", rar: "common", img: "images/charmander.jpg" },
  { id: "squirtle", name: "Squirtle", rar: "common", img: "images/squirtle.jpg" },
  { id: "bulbasaur", name: "Bulbasaur", rar: "common", img: "images/bulbasaur.jpg" },
  { id: "pikachu", name: "Pikachu", rar: "rare", img: "images/pikachu.jpg" },
  { id: "charizard", name: "Charizard", rar: "rare", img: "images/charizard.jpg" },
];
const creatureById = Object.fromEntries(CREATURES.map((c) => [c.id, c]));

// ===== Application state (an object) =====
let state = { money: 0, packs: 0, cards: [], seq: 0 };

// ===== Helpers =====
const $ = (id) => document.getElementById(id);
const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];
const plural = (n) => `${n} card${n === 1 ? "" : "s"}`;

// ===== Local Storage =====
function saveGame() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Could not save progress:", error);
  }
}

function cleanNumber(value, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : min;
}

function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return; // nothing saved yet
    const saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.cards)) return;
    // Validate everything so a damaged save can never break the game.
    state.money = cleanNumber(saved.money, 0, MAX_MONEY);
    state.packs = cleanNumber(saved.packs, 0, MAX_PACKS);
    state.cards = saved.cards.filter((c) => c && creatureById[c.id]);
    state.seq = cleanNumber(saved.seq, state.cards.length, Number.MAX_SAFE_INTEGER);
  } catch (error) {
    console.warn("Saved data could not be read:", error);
  }
}

// ===== Updating the DOM =====
function showMessage(text, kind) {
  const box = $("fb");
  box.className = kind || "";
  box.textContent = text;
}

function cardHTML(creature, extraAttrs) {
  const label = creature.rar === "rare" ? "★ Rare" : "Common";
  return `<article class="card ${creature.rar}" ${extraAttrs || ""}>
    <div class="art"><img src="${creature.img}" alt="${creature.name}" data-rar="${creature.rar}"></div>
    <b>${creature.name}</b>
    <span class="tag">${label}</span>
  </article>`;
}

function render() {
  $("sMoney").textContent = `$${state.money} / $${MAX_MONEY}`;
  $("sPacks").textContent = `${state.packs} / max ${MAX_PACKS}`;
  $("sCards").textContent = plural(state.cards.length);
  $("priceTxt").textContent = `Price: $${PACK_PRICE}`;
  $("bGet").setAttribute("aria-disabled", state.money >= MAX_MONEY);
  $("bBuy").setAttribute("aria-disabled", state.money < PACK_PRICE || state.packs >= MAX_PACKS);
  $("bOpen").setAttribute("aria-disabled", state.packs < 1);
  $("pack").classList.toggle("empty", state.packs < 1);
  $("packNote").textContent =
    state.packs < 1 ? "No packs yet. Buy one to open it." : "Your current pack";
}

// ===== F1 Get money =====
function getMoney() {
  if (state.money >= MAX_MONEY) {
    showMessage(`You’re at the $${MAX_MONEY} cap. Buy a pack to spend some money.`, "err");
    return;
  }
  state.money++;
  saveGame();
  render();
  showMessage(`+$1. You now have $${state.money}.`, "ok");
}

// ===== F2 Buy pack =====
function buyPack() {
  if (state.packs >= MAX_PACKS) {
    showMessage(`You already hold ${MAX_PACKS} packs. Open one first.`, "err");
    return;
  }
  if (state.money < PACK_PRICE) {
    showMessage(`A pack costs $${PACK_PRICE}. You need $${PACK_PRICE - state.money} more.`, "err");
    return;
  }
  state.money -= PACK_PRICE;
  state.packs++;
  saveGame();
  render();
  showMessage(`Pack bought for $${PACK_PRICE}. You have ${state.packs}.`, "ok");
}

// ===== F3 Open pack: 3 commons + 1 rare =====
function openPack() {
  if (state.packs < 1) {
    showMessage("You have no packs. Buy one first.", "err");
    return;
  }
  const commons = CREATURES.filter((c) => c.rar === "common");
  const rares = CREATURES.filter((c) => c.rar === "rare");
  const pulled = [pickRandom(commons), pickRandom(commons), pickRandom(commons), pickRandom(rares)];
  state.packs--;
  pulled.forEach((c) => state.cards.push({ id: c.id, n: ++state.seq }));
  saveGame();
  render();
  $("reveal").innerHTML = pulled.map((c, i) => cardHTML(c, `style="--i:${i}"`)).join("");
  showMessage(`Pack opened! You got ${pulled.map((c) => c.name).join(", ")}.`, "ok");
}

// ===== F5 Inventory =====
function showInventory(visible) {
  $("gameView").hidden = visible;
  $("invView").hidden = !visible;
  if (visible) drawInventory();
  window.scrollTo(0, 0);
}

function drawInventory() {
  const search = $("q").value.trim().toLowerCase();
  const sortBy = $("sort").value;
  const list = state.cards
    .map((item) => Object.assign({ n: item.n }, creatureById[item.id]))
    .filter((c) => c.name && (c.name.toLowerCase().includes(search) || c.rar.includes(search)));

  if (sortBy === "name") list.sort((a, b) => a.name.localeCompare(b.name) || b.n - a.n);
  else if (sortBy === "rar") list.sort((a, b) => (b.rar === "rare") - (a.rar === "rare") || b.n - a.n);
  else list.sort((a, b) => b.n - a.n);

  $("invCount").textContent = `${plural(state.cards.length)} collected · duplicates are shown as separate cards`;
  $("grid").innerHTML = list.map((c) => cardHTML(c)).join("");
  $("empty").hidden = list.length > 0;
  $("empty").textContent = state.cards.length
    ? "No cards match your search."
    : "No cards yet. Open your first pack to start collecting!";
}

// ===== F4 Reset (with confirmation) =====
function resetGame() {
  state = { money: 0, packs: 0, cards: [], seq: 0 };
  saveGame();
  $("reveal").innerHTML = "";
  render();
  showMessage("Game reset. Start fresh with Get $1.", "ok");
}

function cancelReset() {
  showMessage("Reset cancelled. Your progress is safe.");
}

function askToReset() {
  const box = $("fb");
  box.className = "err";
  box.innerHTML =
    "Reset everything? Your money, packs and cards will be deleted for good." +
    '<div class="row"><button class="btn" id="yes">Yes, reset game</button>' +
    '<button class="btn" id="no">Cancel</button></div>';
  $("yes").addEventListener("click", resetGame);
  $("no").addEventListener("click", cancelReset);
  $("no").focus();
}

// ===== Missing picture fallback (no inline attributes) =====
function handleImageError(event) {
  const img = event.target;
  if (img.tagName !== "IMG") return;
  if (img.id === "packArt") {
    img.style.display = "none";
    return;
  }
  const fallback = document.createElement("span");
  fallback.className = "noimg";
  fallback.dataset.rar = img.dataset.rar;
  fallback.textContent = img.alt;
  img.replaceWith(fallback);
}

// ===== DOM events =====
$("bGet").addEventListener("click", getMoney);
$("bBuy").addEventListener("click", buyPack);
$("bOpen").addEventListener("click", openPack);
$("bInv").addEventListener("click", () => showInventory(true));
$("bBack").addEventListener("click", () => showInventory(false));
$("bReset").addEventListener("click", askToReset);
$("q").addEventListener("input", drawInventory);
$("sort").addEventListener("change", drawInventory);
document.addEventListener("error", handleImageError, true); // error events don't bubble, so capture

// ===== Start =====
loadGame();
render();


