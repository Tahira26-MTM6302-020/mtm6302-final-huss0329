/* ==========================================================
   Gotta Scalp Em' All  |  script.js  |  Milestone 3

   STATUS KEY
   [DONE]    = real code that runs now
   [PLANNED] = steps written as comments, built for the final submission

   Only section 2 (selecting DOM elements) is real code. Everything
   else is a plan, so no game interaction works yet.
   ========================================================== */


/* ==========================================================
   1. CONSTANTS AND STATE  [PLANNED]
   ========================================================== */

// Constants (never change while playing):
//   SAVE_KEY      = "pokemonGameSave"
//   MAX_BALANCE   = 100
//   PACK_PRICE    = 5        (assumption, pending client confirmation)
//   MAX_PACKS     = 5        (assumption: the brief mentions 5 and 10)
//   MONEY_PER_CLICK = 1
//   CARDS_PER_PACK  = 4      (3 common + 1 rare)
//   API_URL       = "https://api.pokemontcg.io/v2/cards"

// State (saved to Local Storage):
//   let balance   = 0        number, whole dollars, 0 to MAX_BALANCE
//   let packs     = 0        number, 0 to MAX_PACKS
//   let inventory = []       array of card objects (duplicates are separate entries)
//
// A card object looks like:
//   { id: "base1-58", name: "Pikachu", image: "https://.../58.png", rarity: "Common" }
// Two copies of Pikachu are two objects with the same id. That is fine because
// the inventory is only displayed, never edited one card at a time.

// State that is NOT saved (rebuilt each visit):
//   let lastOpened = []      the 4 cards from the most recent pack
//   let commonPool = []      cards from the API with rarity "Common"
//   let rarePool   = []      cards from the API with rarity "Rare"
//   let isOpening  = false   true while an API request is running

// Calculated, not saved:
//   card count  = inventory.length
//   can afford  = balance >= PACK_PRICE


/* ==========================================================
   2. SELECT DOM ELEMENTS  [DONE]
   ========================================================== */

const balanceEl        = document.getElementById("balance");
const packCountEl      = document.getElementById("pack-count");
const cardCountEl      = document.getElementById("card-count");
const getMoneyBtn      = document.getElementById("get-money-btn");
const buyPackBtn       = document.getElementById("buy-pack-btn");
const openPackBtn      = document.getElementById("open-pack-btn");
const resetBtn         = document.getElementById("reset-btn");
const messageEl        = document.getElementById("message");
const loadingEl        = document.getElementById("loading");
const apiErrorEl       = document.getElementById("api-error");
const retryBtn         = document.getElementById("retry-btn");
const revealListEl     = document.getElementById("reveal-list");
const inventoryListEl  = document.getElementById("inventory-list");
const emptyInventoryEl = document.getElementById("empty-inventory");
const resetDialogEl    = document.getElementById("reset-dialog");
const confirmResetBtn  = document.getElementById("confirm-reset-btn");


/* ==========================================================
   3. HELPER FUNCTIONS  [PLANNED]
   ========================================================== */

// showMessage(text, type)
//   Receives: a string and "success" or "error". Returns nothing.
//   1. Set messageEl.textContent = text.
//   2. Remove the classes is-success and is-error from messageEl.
//   3. Add "is-" + type.
//   4. Remove the hidden attribute so the message is visible.
//   (messageEl has role="status", so screen readers announce the change.)

// clearMessage()
//   Add the hidden attribute to messageEl and empty its text.
//   Called at the start of every action so old messages do not linger.

// updateStats()
//   1. balanceEl.textContent    = "$" + balance
//   2. packCountEl.textContent  = packs
//   3. cardCountEl.textContent  = inventory.length
//   4. Disable buttons that cannot work right now:
//      - getMoneyBtn.disabled when balance === MAX_BALANCE
//      - openPackBtn.disabled when packs === 0 or isOpening is true
//      Keep buyPackBtn enabled so clicking it can explain WHY it failed
//      (not enough money, or too many packs) through showMessage.

// createCardElement(card)
//   Receives a card object, returns a <li class="card"> element.
//   1. Create li, img, and two <p> elements (name and rarity badge).
//   2. img.src = card.image, img.alt = card.name + " trading card".
//   3. Name text = card.name. Badge text = card.rarity.
//   4. Badge class: "badge badge-rare" for Rare, otherwise "badge badge-common".
//   5. If rarity is Rare, add class "card-rare" to the li.
//   6. Return the li. (Use textContent, never innerHTML, for API text.)

// renderCards(listEl, cards)
//   Receives a <ul> and an array of cards. Returns nothing.
//   1. Empty listEl (listEl.replaceChildren()).
//   2. For each card, append createCardElement(card).

// renderInventory()
//   1. If inventory is empty:
//        show emptyInventoryEl, hide inventoryListEl.
//      Else:
//        hide emptyInventoryEl, show inventoryListEl,
//        call renderCards(inventoryListEl, inventory).
//   2. updateStats() so the card count stays correct.

// randomItem(array)
//   Returns array[Math.floor(Math.random() * array.length)].

// pickRandomCards(pool, howMany)
//   Receives an array and a number. Returns an array of that many cards.
//   Pick with randomItem each time. The same card may come up twice in a
//   pack; that is allowed because duplicates are allowed in the inventory.


/* ==========================================================
   4. LOCAL STORAGE  [PLANNED]
   ========================================================== */

// saveGame()
//   1. Build an object: { balance, packs, inventory }.
//   2. localStorage.setItem(SAVE_KEY, JSON.stringify(thatObject)).
//   3. Wrap in try/catch. On failure, showMessage("Progress could not be saved.", "error").
//   Called after every change to money, packs or inventory.

// loadGame()
//   1. Read localStorage.getItem(SAVE_KEY).
//   2. If it is null, keep the starting values (balance 0, packs 0, inventory []).
//   3. Otherwise JSON.parse inside try/catch.
//   4. Validate the result:
//        - balance is a number from 0 to MAX_BALANCE
//        - packs is a number from 0 to MAX_PACKS
//        - inventory is an array and every item has name, image and rarity
//   5. If everything is valid, copy the values into balance, packs, inventory.
//   6. If anything is invalid or parsing fails, remove SAVE_KEY and keep the
//      starting values (return to the initial game state).

// clearSavedData()
//   1. localStorage.removeItem(SAVE_KEY).
//   2. Do NOT call saveGame() here, or the empty state would be saved straight back.


/* ==========================================================
   5. STARTUP  [PLANNED]
   ========================================================== */

// When the page has loaded (script is at the end of <body>, so the DOM exists):
//   1. Set balance = 0, packs = 0, inventory = [] (defaults).
//   2. Call loadGame() to replace them with saved values if valid.
//   3. Call renderInventory() (also runs updateStats()).
//   4. Hide loadingEl, apiErrorEl and messageEl.
//   5. Clear the sample "Last pack opened" cards from revealListEl and show
//      a short prompt such as "Open a pack to see your new cards here."
//      The static sample cards in the HTML exist only so the layout can be
//      judged at this milestone.
//   6. Start loading card pools in the background (see section 7) so the
//      first Open pack click is fast.


/* ==========================================================
   6. CORE INTERACTIONS  [PLANNED]
   ========================================================== */

// ----- F1: Get money -----
// Event: click on getMoneyBtn   →   handler: handleGetMoney()
//   1. clearMessage().
//   2. If balance >= MAX_BALANCE:
//        showMessage("Your balance is at the $100 limit. Buy a pack to spend some.", "error")
//        and stop. Balance stays the same.
//   3. balance = balance + MONEY_PER_CLICK.
//   4. updateStats().
//   5. saveGame().
//   6. Optional: showMessage("+$1", "success") (keep it short).
//   Repeated clicks: each click adds $1 until the limit is reached.

// ----- F2: Buy pack -----
// Event: click on buyPackBtn   →   handler: handleBuyPack()
//   1. clearMessage().
//   2. If balance < PACK_PRICE:
//        showMessage("You need $5 to buy a pack. You have $" + balance + ".", "error")
//        and stop. Nothing changes.
//   3. If packs >= MAX_PACKS:
//        showMessage("You already hold 5 packs. Open one first.", "error") and stop.
//   4. balance = balance - PACK_PRICE.
//   5. packs = packs + 1.
//   6. updateStats().
//   7. saveGame().
//   8. showMessage("Pack bought. You now have " + packs + " pack(s).", "success").

// ----- F3: Open pack -----
// Event: click on openPackBtn   →   handler: handleOpenPack()   (async function)
//   1. clearMessage(). Hide apiErrorEl.
//   2. If isOpening is true, stop (prevents double clicks while loading).
//   3. If packs === 0:
//        showMessage("You have no packs to open. Buy one first.", "error") and stop.
//   4. Set isOpening = true. Show loadingEl. updateStats() to disable the button.
//   5. Make sure the pools exist: if commonPool or rarePool is empty,
//      await loadCardPools() (section 7).
//   6. If loading failed (pools still empty):
//        hide loadingEl, set isOpening = false, show apiErrorEl, and stop.
//        packs and inventory are untouched, so the player loses nothing.
//   7. newCards = pickRandomCards(commonPool, 3)
//                 plus one card from rarePool (randomItem).
//   8. Put the rare card last so it appears as the final reveal.
//   9. packs = packs - 1.
//  10. inventory.push(...newCards).
//  11. lastOpened = newCards.
//  12. Hide loadingEl. Set isOpening = false.
//  13. renderCards(revealListEl, lastOpened).
//  14. renderInventory().
//  15. saveGame().
//  16. showMessage("Pack opened! You pulled " + rareCard.name + ".", "success").
//  Retry button: click on retryBtn → handleOpenPack() again.

// ----- F4: Reset game -----
// Event 1: click on resetBtn   →   handler: handleResetClick()
//   1. Call resetDialogEl.showModal() so the player must confirm.
//      Focus starts on "Keep playing" (autofocus in the HTML).
// Event 2: "close" event on resetDialogEl   →   handler: handleDialogClose()
//   1. If resetDialogEl.returnValue is not "confirm", do nothing.
//      Nothing in the game changes.
//   2. Otherwise:
//        balance = 0; packs = 0; inventory = []; lastOpened = [].
//        clearSavedData().
//        renderInventory() (shows the empty state).
//        Clear revealListEl and hide any error or loading blocks.
//        updateStats().
//        showMessage("Game reset. You are back to $0.", "success").
//   3. Return focus to resetBtn.

// ----- F5: View inventory -----
// No separate button. The inventory is always visible.
//   - renderInventory() runs on startup, after opening a pack, and after reset.
//   - Duplicates appear as separate cards.
//   - Empty inventory shows emptyInventoryEl.
//   - The "Skip to inventory" link moves keyboard users straight to it.

// ----- F6: Save progress -----
// Covered by saveGame() / loadGame() in section 4.
// Triggered at the end of handleGetMoney, handleBuyPack, handleOpenPack,
// and cleared by handleDialogClose.


/* ==========================================================
   7. API: POKÉMON TCG  [PLANNED]
   ========================================================== */

// loadCardPools()   (async, returns true on success and false on failure)
//   Endpoint: https://api.pokemontcg.io/v2/cards
//   Fields needed per card: id, name, images.small, rarity
//   1. try {
//   2.   Request commons:
//          fetch(API_URL + '?q=rarity:"Common"&pageSize=100&select=id,name,images,rarity')
//   3.   Request rares:
//          fetch(API_URL + '?q=rarity:"Rare"&pageSize=100&select=id,name,images,rarity')
//        (Run both at once with Promise.all.)
//   4.   If either response.ok is false, throw an error.
//   5.   Read each response with response.json() and take the .data array.
//   6.   Convert each API card into our card object:
//          { id: card.id, name: card.name, image: card.images.small, rarity: card.rarity }
//   7.   If either list is empty, throw an error ("no cards found").
//   8.   Store the lists in commonPool and rarePool (memory only, so the API
//        is called once per visit).
//   9.   return true.
//   } catch (error) { console.error(error); return false; }
//
//   Loading state: loadingEl is shown by handleOpenPack while this runs.
//   Empty-result state: treated the same as a failure.
//   Failure state: apiErrorEl with a Try again button.
//   Open question to verify early: confirm the exact rarity strings the API
//   returns ("Common", "Rare", "Rare Holo", ...) and decide if "Rare Holo"
//   counts as rare. Test the query in the browser before relying on it.


/* ==========================================================
   8. EVENT LISTENERS  [PLANNED]
   ========================================================== */

// getMoneyBtn.addEventListener("click", handleGetMoney);
// buyPackBtn.addEventListener("click", handleBuyPack);
// openPackBtn.addEventListener("click", handleOpenPack);
// retryBtn.addEventListener("click", handleOpenPack);
// resetBtn.addEventListener("click", handleResetClick);
// resetDialogEl.addEventListener("close", handleDialogClose);


/* ==========================================================
   9. TESTS TO RUN AFTER BUILDING  [PLANNED]
   ========================================================== */

// - 100 clicks of Get $1 reach $100; click 101 shows the limit message.
// - Buy pack with $4 shows an error and changes nothing.
// - Buy a 6th pack shows the limit message.
// - Open pack with 0 packs shows an error.
// - Open pack: packs drops by 1, inventory grows by 4 (3 Common + 1 Rare).
// - Turn off the network: Open pack shows the error and keeps the pack.
// - Refresh: balance, packs and inventory come back.
// - Corrupt the saved JSON by hand: game starts fresh with no console errors.
// - Reset: Cancel changes nothing; Delete everything clears all data and storage.