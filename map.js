(() => {
  const body = document.body;
  const roomId = body.dataset.roomId;
  const roomName = body.dataset.roomName;
  if (!roomId || !roomName) return;

  const roomsKey = "starsite-visited-rooms";
  const unlockedKey = "starsite-map-unlocked";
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

  const title = document.createElement("span");
  title.textContent = "🗺️ Deine Karte";
  const count = document.createElement("span");
  count.className = "map-count";
  count.textContent = visited.length + (visited.length === 1 ? " Raum" : " Räume");
  toggle.append(title, count);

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