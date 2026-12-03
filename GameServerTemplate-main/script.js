(function () {
  "use strict";

  var config = window.SERVER_CONFIG || {};
  var serverId = String(config.serverId || "").trim();
  var validServerId = /^\d+$/.test(serverId);
  var latestServerInfo = null;

  function setText(id, value) {
    var element = document.getElementById(id);
    if (element && value !== undefined && value !== null && value !== "") {
      element.textContent = String(value);
    }
  }

  function setLink(id, href, label) {
    var element = document.getElementById(id);
    if (!element || !href) return;
    var parsedUrl;
    try {
      parsedUrl = new URL(href, window.location.href);
    } catch (error) {
      console.warn("Ignoring an invalid URL in config.js:", error);
      return;
    }
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "steam:") {
      console.warn("Ignoring an unsupported URL protocol in config.js:", parsedUrl.protocol);
      return;
    }
    element.href = href;
    element.hidden = false;
    if (label) element.textContent = label;
  }

  function setServerStatus(message, isOnline) {
    ["hero-indicator", "preview-indicator"].forEach(function (id) {
      var indicator = document.getElementById(id);
      if (indicator) {
        indicator.classList.toggle("is-online", Boolean(isOnline));
        indicator.classList.toggle("is-offline", !isOnline);
      }
    });
    setText("hero-status", message);
    setText("preview-status", isOnline ? "Live" : message);
  }

  function setPlayerCount(players, maxPlayers) {
    var count = Number(players);
    var maximum = Number(maxPlayers);
    if (!Number.isFinite(count) || count < 0) return;

    setText("player-count", count);
    if (Number.isFinite(maximum) && maximum > 0) {
      setText("player-total", maximum);
      var percentage = Math.min(100, Math.round((count / maximum) * 100));
      var meter = document.getElementById("player-meter");
      var fill = document.getElementById("player-meter-fill");
      if (meter) meter.setAttribute("aria-valuenow", String(percentage));
      if (fill) fill.style.width = percentage + "%";
    }
  }

  function applyConfig() {
    var siteName = config.siteName || "Your Server";
    var gameName = config.gameName || "Your Game";
    setText("brand-name", siteName);
    setText("footer-name", siteName);
    setText("preview-server-name", siteName);
    setText("hero-title", config.tagline || "Your next match starts here.");
    setText("hero-description", config.description);
    setText("hero-game-name", gameName);
    setText("preview-game-name", gameName);
    setText("detail-game", gameName);
    setText("detail-version", config.version);
    setText("detail-location", config.location);
    setText("detail-record", config.recordPlayers);
    setText("detail-votes", config.votes);
    setText("about-description", config.about);
    setText("hero-location", config.location);

    document.title = siteName + " | " + gameName;
    var description = document.querySelector('meta[name="description"]');
    if (description && config.description) description.content = config.description;

    var address = String(config.serverAddress || "").trim();
    if (address) {
      setText("server-address", address);
      document.getElementById("copy-button").disabled = false;
    }
    if (config.connectUrl) setLink("connect-link", config.connectUrl);
    if (config.communityUrl) {
      setLink("community-link", config.communityUrl);
      document.getElementById("community-link").rel = "noopener noreferrer";
      document.getElementById("community-note").hidden = true;
    }

    var maximum = Number(config.maxPlayers);
    if (Number.isFinite(maximum) && maximum > 0) {
      setText("player-total", maximum);
      setPlayerCount(0, maximum);
    }

    if (validServerId) {
      document.getElementById("refresh-button").hidden = false;
      document.getElementById("vote-section").hidden = false;
      var voteForm = document.getElementById("vote-form");
      voteForm.action = "https://play-servers.com/server-" + serverId;
      voteForm.rel = "noopener noreferrer";
      setLink("stats-link", "https://play-servers.com/web/statistic/" + serverId + "/");
    } else {
      setServerStatus("Configure a server ID for live stats", false);
    }
  }

  function applyServerInfo(data) {
    if (!data || typeof data !== "object") throw new Error("The server listing returned invalid data.");

    latestServerInfo = data;
    var players = data.players;
    var maximum = data.maxplayers || config.maxPlayers;
    setPlayerCount(players, maximum);
    setText("player-total", maximum || "—");
    if (data.hostname) setText("preview-server-name", data.hostname);
    if (data.gamename) {
      setText("preview-game-name", data.gamename);
      setText("detail-game", data.gamename);
    }
    if (data.version) setText("detail-version", data.version);
    if (data.location) setText("detail-location", data.location);
    else if (data.location_code) setText("detail-location", data.location_code);
    if (data.recordplayers !== undefined) setText("detail-record", data.recordplayers + " players");
    if (data.votes !== undefined) setText("detail-votes", data.votes);
    if (data.ip && data.port && !config.serverAddress) {
      setText("server-address", data.ip + ":" + data.port);
      document.getElementById("copy-button").disabled = false;
    }
    setServerStatus("Live server data", true);
    setText("last-updated", "Updated " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  }

  function refreshServerInfo() {
    if (!validServerId) return Promise.resolve();
    var refreshButton = document.getElementById("refresh-button");
    refreshButton.disabled = true;
    refreshButton.textContent = "Refreshing…";

    return fetch("https://play-servers.com/web/json-" + serverId + ".json", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("The server listing returned HTTP " + response.status + ".");
        return response.json();
      })
      .then(applyServerInfo)
      .catch(function (error) {
        console.warn("Unable to refresh live server data:", error);
        setServerStatus(latestServerInfo ? "Showing last available data" : "Live status unavailable", false);
        setText("last-updated", "Check your connection or server ID");
      })
      .finally(function () {
        refreshButton.disabled = false;
        refreshButton.innerHTML = 'Refresh status <span aria-hidden="true">↻</span>';
      });
  }

  function setupNavigation() {
    var toggle = document.getElementById("menu-toggle");
    var menu = document.getElementById("site-menu");
    toggle.addEventListener("click", function () {
      var expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      menu.classList.toggle("is-open", !expanded);
    });
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        toggle.setAttribute("aria-expanded", "false");
        menu.classList.remove("is-open");
      }
    });
  }

  function setupCopyButton() {
    var button = document.getElementById("copy-button");
    var feedback = document.getElementById("copy-feedback");
    button.addEventListener("click", function () {
      var address = document.getElementById("server-address").textContent;
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        feedback.textContent = "Clipboard access is unavailable. Select the address above to copy it.";
        return;
      }
      navigator.clipboard.writeText(address).then(function () {
        feedback.textContent = "Server address copied.";
      }).catch(function (error) {
        console.warn("Unable to copy the server address:", error);
        feedback.textContent = "Could not access the clipboard. Select the address above to copy it.";
      });
    });
  }

  applyConfig();
  setupNavigation();
  setupCopyButton();
  document.getElementById("refresh-button").addEventListener("click", refreshServerInfo);
  if (validServerId) {
    refreshServerInfo();
    window.setInterval(function () {
      if (document.visibilityState === "visible") refreshServerInfo();
    }, 60000);
  }
})();
