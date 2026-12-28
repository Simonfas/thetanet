import React, { useEffect, useRef, useState } from "react";
import { bindDialogs } from "./site-dialog.js";

export default function SiteDialog() {
  const [request, setRequest] = useState(null);
  const dialog = useRef();
  const english = document.documentElement.lang === "en";
  useEffect(
    () =>
      bindDialogs((next) =>
        setRequest((previous) => {
          previous?.resolve(previous.confirm ? false : undefined);
          return next;
        }),
      ),
    [],
  );
  useEffect(() => {
    if (request && !dialog.current.open) dialog.current.showModal();
  }, [request]);
  function close(value) {
    request.resolve(value);
    dialog.current.close();
    setRequest(null);
  }
  return (
    <dialog
      ref={dialog}
      className="site-dialog"
      aria-label={english ? "Message" : "Besked"}
      onCancel={(event) => {
        event.preventDefault();
        close(request?.confirm ? false : undefined);
      }}
    >
      {request && (
        <>
          <p>{request.message}</p>
          <div className="row">
            {request.confirm && (
              <button className="secondary" onClick={() => close(false)}>
                {english ? "Cancel" : "Annullér"}
              </button>
            )}
            <button
              className="primary"
              autoFocus
              onClick={() => close(request.confirm ? true : undefined)}
            >
              OK
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
