"use strict";

const { contextBridge, ipcRenderer } = require("electron");

function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld("petAPI", {
  getBootstrap: () => ipcRenderer.invoke("pet:get-bootstrap"),
  getDiagnostics: () => ipcRenderer.invoke("pet:get-diagnostics"),
  cycleExpression: () => ipcRenderer.invoke("pet:cycle-expression"),
  setInteractive: (interactive) => ipcRenderer.send("pet:set-interactive", Boolean(interactive)),
  dragStart: () => ipcRenderer.send("pet:drag-start"),
  dragMove: () => ipcRenderer.send("pet:drag-move"),
  dragEnd: () => ipcRenderer.invoke("pet:drag-end"),
  showMenu: () => ipcRenderer.send("pet:show-context-menu"),
  setDialogueOpen: (open) => ipcRenderer.send("pet:set-dialogue-open", Boolean(open)),
  sendUserMessage: (text) => ipcRenderer.invoke("pet:send-user-message", text),
  touchBond: () => ipcRenderer.invoke("pet:touch-bond"),
  onState: (callback) => subscribe("pet:state", callback),
  onCursor: (callback) => subscribe("pet:cursor", callback),
  onDialogueOpen: (callback) => subscribe("pet:open-dialogue", callback),
  onDialogue: (callback) => subscribe("pet:say", callback),
  onBond: (callback) => subscribe("pet:bond", callback),
});
