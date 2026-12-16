(() => {
  const body = document.body;
  const roomId = body.dataset.roomId;
  const roomName = body.dataset.roomName;
  const showMap = body.dataset.mapVisible === "true";
  if (!roomId || !roomName) return;

  const storageKey = "starsite-visited-rooms";
  let visited = [];

  // Read saved rooms safely. Ignore malformed old entries instead of
  // letting one bad entry prevent the map from appearing.
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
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
    try {
      localStorage.setItem(storageKey, JSON.stringify(visited));
    } catch (error) {
      console.warn("StarSite: Räume konnten nicht gespeichert werden.", error);
    }
  }

  if (!showMap) return;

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
  heading.textContent = "Bereits entdeckte Räume";

  const list = document.createElement("ol");
  list.className = "map-list";

  visited.forEach(room => {
    const item = document.createElement("li");
    item.className = "map-room" + (room.id === roomId ? " is-current" : "");

    const dot = document.createElement("span");
    dot.className = "map-dot";
    dot.setAttribute("aria-hidden", "true");

    const name = document.createElement("span");
    name.textContent = room.name;
    item.append(dot, name);

    if (room.id === roomId) {
      const current = document.createElement("span");
      current.className = "map-current";
      current.textContent = "HIER";
      item.append(current);
    }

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