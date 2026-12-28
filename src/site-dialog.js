// Replaces the browser's alert and confirm with ThetaNet's own dialog.
let host;

export function bindDialogs(show) {
  host = show;
  return () => {
    if (host === show) host = null;
  };
}

function open(options) {
  return new Promise((resolve) => {
    if (host) host({ ...options, resolve });
    else resolve(options.confirm ? false : undefined);
  });
}

export const notify = (message) => open({ message }).then(() => undefined);
export const ask = (message) => open({ message, confirm: true }).then(Boolean);
