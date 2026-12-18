(() => {
  "use strict";

  function mount(container, options = {}) {
    const surface = options.surface;
    const sendInput = options.sendInput;
    if (!container || !surface || typeof sendInput !== "function" || !window.ApexRemoteInput) {
      throw new TypeError("A connected stream surface, input sender, and ApexRemoteInput are required.");
    }

    const mode = options.client === "xbox" ? "xbox" : "touch";
    const shell = document.createElement("section");
    shell.className = "apex-remote-session";
    shell.dataset.client = mode;
    const toolbar = document.createElement("div");
    toolbar.className = "apex-remote-toolbar";
    const hint = document.createElement("span");
    hint.className = "apex-remote-hint";
    hint.textContent = mode === "xbox"
      ? "Keyboard + mouse mode · Click the desktop to focus, then use your connected keyboard and mouse."
      : "Touch desktop · Tap to click, drag to move, use two fingers to scroll.";
    const fullscreen = document.createElement("button");
    fullscreen.type = "button";
    fullscreen.textContent = "Full screen";
    fullscreen.addEventListener("click", () => {
      if (shell.requestFullscreen) shell.requestFullscreen().catch(() => {});
    });
    toolbar.append(hint, fullscreen);

    const viewport = document.createElement("div");
    viewport.className = "apex-remote-viewport";
    viewport.setAttribute("role", "application");
    viewport.setAttribute("aria-label", "Remote Windows desktop");
    viewport.append(surface);

    const controls = document.createElement("div");
    controls.className = "apex-remote-touch-controls";
    for (const [label, button] of [["Left click", "left"], ["Right click", "right"], ["Middle click", "middle"]]) {
      const control = document.createElement("button");
      control.type = "button";
      control.textContent = label;
      control.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        bridge.sendButton(button, "down");
        bridge.sendButton(button, "up");
      });
      controls.append(control);
    }

    const keyboard = document.createElement("input");
    keyboard.className = "apex-remote-text-input";
    keyboard.type = "text";
    keyboard.autocomplete = "off";
    keyboard.autocapitalize = "off";
    keyboard.spellcheck = false;
    keyboard.placeholder = "Type here to send text to Windows…";
    keyboard.setAttribute("aria-label", "Send text to remote Windows desktop");
    keyboard.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      bridge.sendText(keyboard.value);
      keyboard.value = "";
      event.preventDefault();
    });

    shell.append(toolbar, viewport, controls, keyboard);
    container.replaceChildren(shell);
    viewport.append(surface);

    const bridge = window.ApexRemoteInput.createRemoteInputBridge(surface, sendInput, { touch: mode !== "xbox" });
    const style = document.createElement("style");
    style.textContent = `
      .apex-remote-session{display:grid;gap:10px;width:100%;min-height:0}
      .apex-remote-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .apex-remote-hint{font-size:12px;color:#667188}
      .apex-remote-session button{min-height:44px;padding:10px 14px;border:0;border-radius:9px;background:#2864e8;color:#fff;font-weight:700;cursor:pointer}
      .apex-remote-viewport{position:relative;width:100%;min-height:240px;aspect-ratio:16/9;background:#101827;border-radius:12px;overflow:hidden;touch-action:none}
      .apex-remote-viewport>*{width:100%;height:100%;object-fit:contain;display:block}
      .apex-remote-viewport:focus-within{outline:2px solid #2864e8;outline-offset:2px}
      .apex-remote-touch-controls{display:flex;gap:8px;flex-wrap:wrap}
      .apex-remote-text-input{width:100%;min-height:44px;padding:10px 12px;border:1px solid #dfe5ef;border-radius:9px;font:inherit}
      .apex-remote-session[data-client=xbox] .apex-remote-touch-controls,
      .apex-remote-session[data-client=xbox] .apex-remote-text-input{display:none}
      @media(max-width:700px){.apex-remote-viewport{aspect-ratio:4/3;min-height:220px}.apex-remote-toolbar button{width:100%}}
      @media(orientation:portrait) and (max-width:900px){.apex-remote-viewport{aspect-ratio:3/4}}
    `;
    shell.append(style);

    return {
      bridge,
      destroy() {
        bridge.destroy();
        container.replaceChildren();
      }
    };
  }

  window.ApexRemoteSession = Object.freeze({ mount });
})();
