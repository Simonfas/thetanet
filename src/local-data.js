// Reads only this browser's localStorage. Nothing is sent to the server.
function parse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function localData(now = new Date()) {
  let items = [];
  let available = true;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      items.push({ key, value: parse(localStorage.getItem(key)) });
    }
  } catch {
    available = false;
    items = [];
  }
  return {
    format: "thetanet-local-data",
    version: 1,
    exported: now.toISOString(),
    site: location.origin,
    storage: "localStorage",
    available,
    note: "Data stored by ThetaNet in this browser. Server-side forms are not included.",
    items,
  };
}

export function downloadLocalData() {
  const blob = new Blob([JSON.stringify(localData(), null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.download = "ThetaNet-mine-data.json";
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
