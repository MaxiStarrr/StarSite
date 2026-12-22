(() => {
  const body = document.body;
  const roomId = body.dataset.roomId;
  const roomName = body.dataset.roomName;
  if (!roomId || !roomName) return;

  const roomsKey = "starsite-visited-rooms";
  const unlockedKey = "starsite-map-unlocked";
  const inventoryKey = "starsite-inventory-items";
  const currencyKey = "starsite-currency-balances";
  const currenciesUnlockedKey = "starsite-currencies-unlocked";
  const fishingCatchesKey = "starsite-fishing-catches";
  const fishingAtlasPath = "assets/Angelbares-atlas-alpha.png?v=3";

  // Stable item IDs: future sprites can be added here without changing existing IDs.
  const itemCatalog = {
    Item001: {
      id: "Item001",
      name: "GrafittiKey",
      image: "assets/items/Item001.png?v=2",
      alt: "GrafittiKey, goldener Schlüssel"
    },
    Item009: {
      id: "Item009",
      name: "Karte",
      image: "assets/items/Item009.png",
      alt: "Gefaltete Karte"
    },
    Item002: {
      id: "Item002",
      name: "Fischschlüssel",
      image: "assets/items/Item002.png?v=3",
      alt: "Blau-grauer Fischgräten-Schlüssel"
    },
    Item004: {
      id: "Item004",
      name: "???Key",
      image: "assets/items/Item004.png?v=1",
      alt: "???Key"
    },
    Item005: {
      id: "Item005",
      name: "Item05",
      image: "assets/items/Item005.png",
      alt: "Item05"
    },
    Item013: {
      id: "Item013",
      name: "Angel",
      image: "assets/items/Item013.png?v=1",
      alt: "Angel"
    }
  };

  // Cropped coordinates in the transparent 360 x 240 atlas, ordered as in the
  // original sprite sheet. Angelbar06 is a displayed dud, never an inventory item.
  const fishingSprites = {
    Angelbar01: { x: 8, y: 22, width: 105, height: 74 },
    Angelbar02: { x: 131, y: 7, width: 97, height: 106 },
    Angelbar03: { x: 248, y: 31, width: 105, height: 58 },
    Angelbar04: { x: 8, y: 162, width: 104, height: 34 },
    Angelbar05: { x: 128, y: 155, width: 104, height: 49 },
    Angelbar06: { x: 248, y: 130, width: 102, height: 100 }
  };

  function setFishingSprite(element, fishId, maxWidth, maxHeight) {
    const sprite = fishingSprites[fishId];
    if (!sprite || !element) return false;

    // The compressed, valid atlas is 240 x 160. Sprite coordinates above are
    // stored relative to the original 360 x 240 artwork and scaled here.
    const atlasRatio = 2 / 3;
    const sourceX = sprite.x * atlasRatio;
    const sourceY = sprite.y * atlasRatio;
    const sourceWidth = sprite.width * atlasRatio;
    const sourceHeight = sprite.height * atlasRatio;
    // Never upscale the low-resolution source atlas. Enlarging it with CSS
    // created the blurred, blocky fish visible in the dialogue and inventory.
    // Keep a 1:1 pixel mapping whenever the available space permits it.
    const scale = Math.min(1, maxWidth / sourceWidth, maxHeight / sourceHeight);
    const displayWidth = sourceWidth * scale;
    const displayHeight = sourceHeight * scale;

    // Use a real <img> inside a clipped viewport. This avoids background
    // sprite rendering inconsistencies and keeps the transparent edges intact.
    element.replaceChildren();
    element.style.position = "relative";
    element.style.display = "block";
    element.style.width = displayWidth.toFixed(2) + "px";
    element.style.height = displayHeight.toFixed(2) + "px";
    element.style.minWidth = "0";
    element.style.minHeight = "0";
    element.style.maxWidth = "100%";
    element.style.overflow = "hidden";
    element.style.flex = "0 0 auto";
    element.setAttribute("role", "img");
    element.setAttribute("aria-label", fishId);

    const image = document.createElement("img");
    image.src = fishingAtlasPath;
    image.alt = fishId;
    image.draggable = false;
    image.decoding = "async";
    image.style.position = "absolute";
    image.style.display = "block";
    image.style.left = (-sourceX * scale).toFixed(2) + "px";
    image.style.top = (-sourceY * scale).toFixed(2) + "px";
    image.style.width = (240 * scale).toFixed(2) + "px";
    image.style.height = (160 * scale).toFixed(2) + "px";
    image.style.maxWidth = "none";
    image.style.maxHeight = "none";
    image.style.objectFit = "fill";
    image.addEventListener("error", () => {
      element.textContent = fishId;
      element.style.display = "grid";
      element.style.placeItems = "center";
      element.style.color = "#8b6965";
      element.style.fontSize = "10px";
      console.error("StarSite: Angel-Sprite konnte nicht geladen werden:", fishingAtlasPath);
    }, { once: true });
    element.append(image);
    return true;
  }

  function getFishingCatches() {
    const catches = {};
    try {
      const saved = JSON.parse(localStorage.getItem(fishingCatchesKey) || "{}");
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) return catches;
      Object.keys(fishingSprites).forEach(fishId => {
        if (fishId === "Angelbar06") return;
        const quantity = saved[fishId];
        if (Number.isSafeInteger(quantity) && quantity > 0) catches[fishId] = quantity;
      });
    } catch (error) {
      console.warn("StarSite: Angel-Fänge konnten nicht gelesen werden.", error);
    }
    return catches;
  }

  function addFishingCatch(fishId) {
    if (!Object.prototype.hasOwnProperty.call(fishingSprites, fishId) || fishId === "Angelbar06") {
      console.warn("StarSite: Dieser Fang kann nicht eingelagert werden:", fishId);
      return false;
    }
    const catches = getFishingCatches();
    const currentQuantity = catches[fishId] || 0;
    if (currentQuantity >= Number.MAX_SAFE_INTEGER) return false;
    catches[fishId] = currentQuantity + 1;
    try {
      localStorage.setItem(fishingCatchesKey, JSON.stringify(catches));
    } catch (error) {
      console.warn("StarSite: Angel-Fang konnte nicht gespeichert werden.", error);
      return false;
    }
    renderInventory();
    window.dispatchEvent(new CustomEvent("starsite:fishing-catch-updated", {
      detail: { fishId, quantity: catches[fishId] }
    }));
    return catches[fishId];
  }

  function getInventory() {
    try {
      const saved = JSON.parse(localStorage.getItem(inventoryKey) || "[]");
      if (!Array.isArray(saved)) return [];
      return [...new Set(saved.filter(id => Object.prototype.hasOwnProperty.call(itemCatalog, id)))];
    } catch (error) {
      console.warn("StarSite: Inventar konnte nicht gelesen werden.", error);
      return [];
    }
  }

  function hasInventoryItem(itemId) {
    return getInventory().includes(itemId);
  }

  function getCurrencyBalances() {
    const defaults = { question: 0, fish: 0 };
    try {
      const saved = JSON.parse(localStorage.getItem(currencyKey) || "{}");
      return {
        question: Number.isSafeInteger(saved.question) && saved.question >= 0 ? saved.question : 0,
        fish: Number.isSafeInteger(saved.fish) && saved.fish >= 0 ? saved.fish : 0
      };
    } catch (error) {
      console.warn("StarSite: Münzbestand konnte nicht gelesen werden.", error);
      return defaults;
    }
  }

  function areCurrenciesUnlocked() {
    try {
      return localStorage.getItem(currenciesUnlockedKey) === "true";
    } catch (error) {
      return false;
    }
  }

  function saveCurrencyBalances(balances) {
    try {
      localStorage.setItem(currencyKey, JSON.stringify(balances));
      return true;
    } catch (error) {
      console.warn("StarSite: Münzbestand konnte nicht gespeichert werden.", error);
      return false;
    }
  }

  function notifyCurrencyUpdate() {
    renderInventory();
    window.dispatchEvent(new CustomEvent("starsite:currency-updated", {
      detail: { balances: getCurrencyBalances() }
    }));
  }

  function unlockCurrencies() {
    try {
      localStorage.setItem(currenciesUnlockedKey, "true");
      if (localStorage.getItem(currencyKey) === null) {
        saveCurrencyBalances({ question: 0, fish: 0 });
      }
      notifyCurrencyUpdate();
      return true;
    } catch (error) {
      console.warn("StarSite: Währungen konnten nicht freigeschaltet werden.", error);
      return false;
    }
  }

  function getCurrencyBalance(currencyId) {
    const balances = getCurrencyBalances();
    return Object.prototype.hasOwnProperty.call(balances, currencyId) ? balances[currencyId] : 0;
  }

  function changeCurrency(currencyId, amount) {
    if (!["question", "fish"].includes(currencyId) || !Number.isSafeInteger(amount) || amount <= 0) {
      return false;
    }
    const balances = getCurrencyBalances();
    if (balances[currencyId] + amount > Number.MAX_SAFE_INTEGER) return false;
    balances[currencyId] += amount;
    if (!saveCurrencyBalances(balances)) return false;
    if (!areCurrenciesUnlocked()) {
      try { localStorage.setItem(currenciesUnlockedKey, "true"); } catch (error) {}
    }
    notifyCurrencyUpdate();
    return true;
  }

  function spendCurrency(currencyId, amount) {
    if (!["question", "fish"].includes(currencyId) || !Number.isSafeInteger(amount) || amount <= 0) {
      return false;
    }
    const balances = getCurrencyBalances();
    if (balances[currencyId] < amount) return false;
    balances[currencyId] -= amount;
    if (!saveCurrencyBalances(balances)) return false;
    notifyCurrencyUpdate();
    return true;
  }

  function renderInventory() {
    const count = document.querySelector("#inventory-count");
    const list = document.querySelector("#inventory-items");
    if (!count || !list) return;

    const items = getInventory();
    const fishingCatches = getFishingCatches();
    const totalFishingCatches = Object.values(fishingCatches).reduce((sum, quantity) => sum + quantity, 0);
    count.textContent = String(items.length + totalFishingCatches);
    list.replaceChildren();

    const balances = getCurrencyBalances();
    inventoryCurrencySection.hidden = !areCurrenciesUnlocked();
    questionCurrencyValue.textContent = String(balances.question);
    fishCurrencyValue.textContent = String(balances.fish);

    if (items.length === 0 && totalFishingCatches === 0) {
      const empty = document.createElement("p");
      empty.className = "inventory-empty";
      empty.textContent = "Hier ist noch alles leer. Entdeckte Gegenstände und Fänge erscheinen hier.";
      list.append(empty);
      return;
    }

    items.forEach(itemId => {
      const itemData = itemCatalog[itemId];
      const card = document.createElement("div");
      card.className = "inventory-item-card";
      const image = document.createElement("img");
      image.className = "inventory-item-image";
      image.src = itemData.image;
      image.alt = itemData.alt;
      image.draggable = false;
      image.addEventListener("error", () => {
        const placeholder = document.createElement("span");
        placeholder.className = "inventory-item-placeholder";
        placeholder.textContent = itemData.id.replace("Item", "");
        placeholder.setAttribute("aria-label", itemData.name + " Bild folgt");
        image.replaceWith(placeholder);
      }, { once: true });
      const name = document.createElement("span");
      name.className = "inventory-item-name";
      name.textContent = itemData.name;
      const id = document.createElement("span");
      id.className = "inventory-item-id";
      id.textContent = itemData.id;
      card.append(image, name, id);
      list.append(card);
    });

    Object.keys(fishingSprites).forEach(fishId => {
      const quantity = fishingCatches[fishId] || 0;
      if (quantity < 1) return;
      const card = document.createElement("div");
      card.className = "inventory-item-card fishing-inventory-card";
      const image = document.createElement("div");
      image.className = "inventory-item-image fishing-inventory-sprite";
      setFishingSprite(image, fishId, 100, 53);
      const name = document.createElement("span");
      name.className = "inventory-item-name";
      name.textContent = fishId;
      const id = document.createElement("span");
      id.className = "inventory-item-id";
      id.textContent = "× " + String(quantity);
      card.append(image, name, id);
      list.append(card);
    });
  }

  function addInventoryItem(itemId) {
    if (!Object.prototype.hasOwnProperty.call(itemCatalog, itemId)) {
      console.warn("StarSite: Unbekannte Item-ID:", itemId);
      return false;
    }

    const items = getInventory();
    if (items.includes(itemId)) return false;
    items.push(itemId);

    try {
      localStorage.setItem(inventoryKey, JSON.stringify(items));
    } catch (error) {
      console.warn("StarSite: Gegenstand konnte nicht gespeichert werden.", error);
      return false;
    }

    renderInventory();
    window.dispatchEvent(new CustomEvent("starsite:inventory-updated", {
      detail: { itemId }
    }));
    return true;
  }

  // This small API is used by room interactions to award items and check keys.
  window.StarSiteInventory = {
    add: addInventoryItem,
    has: hasInventoryItem,
    list: getInventory,
    getFishingCatches,
    addFishingCatch,
    setFishingSprite,
    unlockCurrencies,
    getCurrencyBalance,
    getCurrencies: getCurrencyBalances,
    addCurrency: changeCurrency,
    spendCurrency
  };

  const inventory = document.createElement("aside");
  inventory.id = "starsite-inventory";
  inventory.setAttribute("aria-label", "Inventar");

  const inventoryPanel = document.createElement("div");
  inventoryPanel.className = "inventory-panel";
  inventoryPanel.hidden = true;

  const inventoryHeading = document.createElement("p");
  inventoryHeading.className = "inventory-heading";
  inventoryHeading.textContent = "DEINE GEGENSTÄNDE";

  const inventoryItems = document.createElement("div");
  inventoryItems.className = "inventory-items";
  inventoryItems.id = "inventory-items";

  const inventoryCurrencySection = document.createElement("section");
  inventoryCurrencySection.className = "inventory-currencies";
  inventoryCurrencySection.hidden = true;

  const inventoryCurrencyHeading = document.createElement("p");
  inventoryCurrencyHeading.className = "inventory-currency-heading";
  inventoryCurrencyHeading.textContent = "DEINE MÜNZEN";

  const currencyList = document.createElement("div");
  currencyList.className = "inventory-currency-list";

  const questionCurrencyRow = document.createElement("div");
  questionCurrencyRow.className = "inventory-currency-row";
  const questionCurrencyName = document.createElement("span");
  questionCurrencyName.textContent = "?-Coins";
  const questionCurrencyValue = document.createElement("strong");
  questionCurrencyValue.textContent = "0";
  questionCurrencyRow.append(questionCurrencyName, questionCurrencyValue);

  const fishCurrencyRow = document.createElement("div");
  fishCurrencyRow.className = "inventory-currency-row";
  const fishCurrencyName = document.createElement("span");
  fishCurrencyName.textContent = "Fisch-Coins";
  const fishCurrencyValue = document.createElement("strong");
  fishCurrencyValue.textContent = "0";
  fishCurrencyRow.append(fishCurrencyName, fishCurrencyValue);

  currencyList.append(questionCurrencyRow, fishCurrencyRow);
  inventoryCurrencySection.append(inventoryCurrencyHeading, currencyList);
  inventoryPanel.append(inventoryHeading, inventoryCurrencySection, inventoryItems);

  const inventoryToggle = document.createElement("button");
  inventoryToggle.className = "inventory-toggle";
  inventoryToggle.type = "button";
  inventoryToggle.setAttribute("aria-expanded", "false");
  inventoryToggle.setAttribute("aria-controls", "inventory-items");

  const inventoryTitle = document.createElement("span");
  inventoryTitle.className = "inventory-title";
  inventoryTitle.textContent = "Inventar";

  const inventoryCount = document.createElement("span");
  inventoryCount.className = "inventory-count";
  inventoryCount.id = "inventory-count";

  inventoryToggle.append(inventoryTitle, inventoryCount);
  inventoryToggle.addEventListener("click", () => {
    const isOpen = inventoryToggle.getAttribute("aria-expanded") === "true";
    inventoryToggle.setAttribute("aria-expanded", String(!isOpen));
    inventoryPanel.hidden = isOpen;
  });

  inventory.append(inventoryPanel, inventoryToggle);
  body.append(inventory);
  renderInventory();
  window.addEventListener("storage", renderInventory);

  // A small modal appears only when a genuinely new item is added.
  function showItemAcquired(itemId) {
    const itemData = itemCatalog[itemId];
    if (!itemData) return;

    const existing = document.querySelector("#starsite-item-acquired");
    if (existing) existing.remove();

    const previousFocus = document.activeElement;
    const overlay = document.createElement("div");
    overlay.id = "starsite-item-acquired";
    overlay.className = "item-acquired-overlay";
    overlay.setAttribute("role", "presentation");

    const panel = document.createElement("section");
    panel.className = "item-acquired-card";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "item-acquired-title");

    const eyebrow = document.createElement("p");
    eyebrow.className = "item-acquired-eyebrow";
    eyebrow.textContent = "GEGENSTAND ERHALTEN";

    const image = document.createElement("img");
    image.className = "item-acquired-image";
    image.src = itemData.image;
    image.alt = itemData.alt;
    image.draggable = false;

    const heading = document.createElement("h2");
    heading.className = "item-acquired-title";
    heading.id = "item-acquired-title";
    heading.textContent = itemData.name;

    const description = document.createElement("p");
    description.className = "item-acquired-description";
    description.textContent = "Der Gegenstand wurde deinem Inventar hinzugefügt.";

    const close = document.createElement("button");
    close.className = "item-acquired-close";
    close.type = "button";
    close.textContent = "Ins Inventar";

    const dismiss = () => {
      overlay.remove();
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
    };
    close.addEventListener("click", dismiss);
    overlay.addEventListener("click", event => {
      if (event.target === overlay) dismiss();
    });
    overlay.addEventListener("keydown", event => {
      if (event.key === "Escape") dismiss();
    });

    panel.append(eyebrow, image, heading, description, close);
    overlay.append(panel);
    body.append(overlay);
    close.focus();
  }

  const mapIconPath = new URL("assets/items/Item009.png?v=15", document.baseURI).href;
  let visited = [];

  try {
    const saved = JSON.parse(localStorage.getItem(roomsKey) || "[]");
    if (Array.isArray(saved)) {
      visited = saved.filter(room =>
        room && typeof room.id === "string" && typeof room.name === "string"
      );
    }
  } catch (error) {
    console.warn("StarSite: Gespeicherte Räume konnten nicht gelesen werden.", error);
  }

  if (!visited.some(room => room.id === roomId)) {
    visited.push({ id: roomId, name: roomName });
  }

  try {
    localStorage.setItem(roomsKey, JSON.stringify(visited));
  } catch (error) {
    console.warn("StarSite: Räume konnten nicht gespeichert werden.", error);
  }

  // The map unlocks permanently as soon as the first room is reached.
  const hasReachedFirstRoom = visited.some(room => room.id === "first-room" || room.id === "haus1");
  if (hasReachedFirstRoom) {
    try {
      localStorage.setItem(unlockedKey, "true");
    } catch (error) {
      console.warn("StarSite: Karten-Freischaltung konnte nicht gespeichert werden.", error);
    }
  }

  let mapUnlocked = hasReachedFirstRoom;
  try {
    mapUnlocked = mapUnlocked || localStorage.getItem(unlockedKey) === "true";
  } catch (error) {
    console.warn("StarSite: Karten-Freischaltung konnte nicht gelesen werden.", error);
  }
  if (body.dataset.mapVisible !== "true") return;

  const map = document.createElement("aside");
  map.id = "starsite-map";
  map.setAttribute("aria-label", "Karte der bereits besuchten Räume");

  const toggle = document.createElement("button");
  toggle.className = "map-toggle";
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");

  const iconWrap = document.createElement("span");
  iconWrap.className = "map-icon-wrap";

  const icon = document.createElement("img");
  icon.className = "map-icon";
  icon.src = mapIconPath;
  icon.alt = "Karte";
  icon.width = 28;
  icon.height = 28;
  icon.loading = "eager";
  icon.decoding = "async";
  icon.draggable = false;
  // Display size is controlled centrally by map.css, without inline overrides.

  const iconFallback = document.createElement("span");
  iconFallback.className = "map-icon-fallback";
  iconFallback.textContent = "🗺️";
  iconFallback.hidden = true;

  icon.addEventListener("error", () => {
    console.error("StarSite: Item009 konnte nicht geladen werden:", mapIconPath);
    icon.hidden = true;
    iconFallback.hidden = false;
  });
  icon.addEventListener("load", () => {
    icon.hidden = false;
    iconFallback.hidden = true;
  });
  iconWrap.append(icon, iconFallback);

  const title = document.createElement("span");
  title.className = "map-title";
  title.textContent = "Deine Karte";

  const count = document.createElement("span");
  count.className = "map-count";
  count.textContent = visited.length + (visited.length === 1 ? " Raum" : " Räume");
  toggle.append(iconWrap, title, count);

  const panel = document.createElement("div");
  panel.className = "map-panel";
  panel.hidden = true;

  const heading = document.createElement("p");
  heading.className = "map-heading";
  heading.textContent = "Deine entdeckten Räume";

  const list = document.createElement("ol");
  list.className = "map-list";

  visited.forEach(room => {
    const item = document.createElement("li");
    item.className = "map-room" + (room.id === roomId ? " is-current" : "");

    const card = document.createElement("div");
    card.className = "map-room-card";

    const marker = document.createElement("span");
    marker.className = "map-room-marker";
    marker.textContent = room.id === roomId ? "✦" : "♡";

    const name = document.createElement("span");
    name.className = "map-room-name";
    name.textContent = room.name;

    card.append(marker, name);

    if (room.id === roomId) {
      const current = document.createElement("span");
      current.className = "map-current";
      current.textContent = "DU BIST HIER";
      card.append(current);
    }

    item.append(card);
    list.append(item);
  });

  panel.append(heading, list);
  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    panel.hidden = isOpen;
  });

  map.append(toggle, panel);
  document.body.append(map);
})();