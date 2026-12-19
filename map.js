(() => {
  const body = document.body;
  const roomId = body.dataset.roomId;
  const roomName = body.dataset.roomName;
  if (!roomId || !roomName) return;

  const roomsKey = "starsite-visited-rooms";
  const unlockedKey = "starsite-map-unlocked";
  const inventoryKey = "starsite-inventory-items";

  // Stable item IDs: future sprites can be added here without changing existing IDs.
  const itemCatalog = {
    Item001: {
      id: "Item001",
      name: "Schlüssel",
      image: "assets/items/Item001.png",
      alt: "Goldener Schlüssel"
    },
    Item009: {
      id: "Item009",
      name: "Karte",
      image: "assets/items/Item009.png",
      alt: "Gefaltete Karte"
    }
  };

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

  function renderInventory() {
    const count = document.querySelector("#inventory-count");
    const list = document.querySelector("#inventory-items");
    if (!count || !list) return;

    const items = getInventory();
    count.textContent = String(items.length);
    list.replaceChildren();

    if (items.length === 0) {
      const empty = document.createElement("p");
      empty.className = "inventory-empty";
      empty.textContent = "Hier ist noch alles leer. Entdeckte Gegenstände erscheinen hier.";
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
      const name = document.createElement("span");
      name.className = "inventory-item-name";
      name.textContent = itemData.name;
      const id = document.createElement("span");
      id.className = "inventory-item-id";
      id.textContent = itemData.id;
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
    if (!items.includes(itemId)) items.push(itemId);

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
    list: getInventory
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

  inventoryPanel.append(inventoryHeading, inventoryItems);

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

  const mapIconPath = "assets/items/Item009.png";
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
  if (!mapUnlocked || body.dataset.mapVisible !== "true") return;

  const map = document.createElement("aside");
  map.id = "starsite-map";
  map.setAttribute("aria-label", "Karte der bereits besuchten Räume");

  const toggle = document.createElement("button");
  toggle.className = "map-toggle";
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "true");

  const icon = document.createElement("img");
  icon.className = "map-icon";
  icon.src = mapIconPath;
  icon.alt = "";
  icon.draggable = false;

  const title = document.createElement("span");
  title.className = "map-title";
  title.textContent = "Deine Karte";

  const count = document.createElement("span");
  count.className = "map-count";
  count.textContent = visited.length + (visited.length === 1 ? " Raum" : " Räume");
  toggle.append(icon, title, count);

  const panel = document.createElement("div");
  panel.className = "map-panel";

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