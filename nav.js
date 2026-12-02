/* ============================================================
   Naruto-Arena — shared top-nav behaviour
   Dropdown menus (Game Manual / Ladders / Ninja Missions),
   keyboard accessibility, mobile hamburger, and active-state
   detection by current page. No gameplay/system logic here.
   ============================================================ */
(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState !== "loading") { fn(); }
    else { document.addEventListener("DOMContentLoaded", fn); }
  }

  ready(function () {
    // ── Shared website hero banner rotation across all public website pages ──
    // Excludes game client pages (selection.html, ingame.html).
    var pageName = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    var isGameClient = pageName === "selection.html" || pageName === "ingame.html" || pageName === "selection-login.html";

    if (!isGameClient) {
      var heroList = Array.prototype.slice.call(document.querySelectorAll(".ca-hero"));
      var navEl = document.querySelector(".ca-nav");

      if (!heroList.length && navEl && navEl.parentNode) {
        var heroHeader = document.createElement("header");
        heroHeader.className = "ca-hero";
        heroHeader.setAttribute("aria-label", "Naruto-Arena banner");
        heroHeader.innerHTML =
          '<div class="ca-hero-inner">' +
            '<div class="ca-hero-arrow ca-hero-arrow--left" aria-hidden="true">&#9665;</div>' +
            '<div class="ca-hero-center">' +
              '<a class="ca-hero-play" href="selection.html" data-game-window>&#8250; START PLAYING</a>' +
              '<div class="ca-hero-wordmark" aria-label="Naruto-Arena">' +
                '<span class="ca-hero-word">NARUTO</span>' +
                '<svg class="ca-hero-seal" viewBox="0 0 40 46" fill="none" aria-hidden="true">' +
                  '<polygon points="20,2 38,12 38,34 20,44 2,34 2,12" stroke="#e8801a" stroke-width="1.5" fill="rgba(232,128,26,0.12)"/>' +
                  '<text x="20" y="29" text-anchor="middle" fill="#e8801a" font-size="12" font-weight="900" font-family="system-ui,sans-serif">&#9889;</text>' +
                '</svg>' +
                '<span class="ca-hero-word">ARENA</span>' +
              '</div>' +
              '<p class="ca-hero-tagline">YOUR #1 ONLINE SHINOBI STRATEGY GAME</p>' +
            '</div>' +
            '<div class="ca-hero-arrow ca-hero-arrow--right" aria-hidden="true">&#9655;</div>' +
          '</div>';
        navEl.parentNode.insertBefore(heroHeader, navEl.nextSibling);
        heroList = [heroHeader];
      }

      heroList.forEach(function (hero) {
        hero.classList.remove("ca-hero--compact");

        // Keep older hand-written banners aligned with the Home banner.
        var leftArrow = hero.querySelector(".ca-hero-arrow--left");
        var rightArrow = hero.querySelector(".ca-hero-arrow--right");
        var playLink = hero.querySelector(".ca-hero-play");
        var sealText = hero.querySelector(".ca-hero-seal text");
        var sealOutline = hero.querySelector(".ca-hero-seal polygon");
        if (leftArrow) { leftArrow.textContent = "\u25c1"; }
        if (rightArrow) { rightArrow.textContent = "\u25b7"; }
        if (playLink) { playLink.textContent = "\u203a START PLAYING"; }
        if (sealText) {
          sealText.textContent = "\u26a1";
          sealText.setAttribute("font-size", "12");
          sealText.removeAttribute("letter-spacing");
        }
        if (sealOutline) {
          sealOutline.setAttribute("fill", "rgba(232,128,26,0.12)");
        }

        if (hero.querySelector(".ca-hero-banners")) { return; }

        var banners = document.createElement("div");
        banners.className = "ca-hero-banners";
        banners.setAttribute("aria-hidden", "true");

        ["cloud", "leaf", "sound", "sand"].forEach(function (name) {
          var banner = document.createElement("span");
          banner.className = "ca-hero-banner ca-hero-banner--" + name;
          banners.appendChild(banner);
        });

        hero.insertBefore(banners, hero.firstChild);
      });

      // ── Shared website footer component across all public website pages ──
      var existingFooter = document.querySelector(".ca-site-footer");
      if (!existingFooter) {
        var oldFooter = document.querySelector(".gi-footer, .mn-footer, .ms-footer, .st-footer, footer");
        var footerEl = document.createElement("footer");
        footerEl.className = "ca-site-footer";
        footerEl.innerHTML =
          '<div class="ca-site-footer-inner">' +
            '<div class="ca-site-footer-social">' +
              '<span class="ca-site-footer-badge">NA</span>' +
            '</div>' +
            '<nav class="ca-site-footer-links" aria-label="Footer Navigation">' +
              '<a href="manual.html">Game Manual</a>' +
              '<a href="charactersandskills.html">Characters &amp; Skills</a>' +
              '<a href="missions.html">Ninja Missions</a>' +
              '<a href="leaderboards.html">Ladder &amp; Ranks</a>' +
              '<a href="clanprofile.html">Clans</a>' +
              '<a href="index.html">News</a>' +
              '<a href="https://discord.gg/D7GyJVfHPM" target="_blank" rel="noopener">Discord</a>' +
              '<a href="https://www.patreon.com/cw/narenalive" target="_blank" rel="noopener">Patreon</a>' +
            '</nav>' +
            '<nav class="ca-site-footer-legal" aria-label="Legal">' +
              '<a href="legal.html#privacy">Privacy Notice</a>' +
              '<a href="legal.html#terms">Terms of Service</a>' +
              '<a href="legal.html#copyright">Copyright</a>' +
            '</nav>' +
            '<p class="ca-site-footer-copy">&copy; 2026 Naruto-Arena, a fan-made game. Naruto &copy; Masashi Kishimoto / Shueisha. Not affiliated with or endorsed by the rights holders.</p>' +
          '</div>';
        if (oldFooter && oldFooter.parentNode) {
          oldFooter.parentNode.replaceChild(footerEl, oldFooter);
        } else {
          document.body.appendChild(footerEl);
        }
      }
    }

    var nav = document.querySelector(".ca-nav");
    var navLinks = document.querySelector(".ca-nav-links");
    if (!nav || !navLinks) { return; }

    // Use the same compact wordmark on every shared website header.
    var brandLink = nav.querySelector(".ca-nav-seal");
    if (brandLink) {
      brandLink.innerHTML = '<span class="ca-nav-wordmark"><span>NARUTO</span><span>ARENA</span></span>';

      // Small Discord and Patreon links to the left of the wordmark. They share one
      // wrapper so the nav keeps its three-column layout.
      if (!nav.querySelector(".ca-nav-discord") && brandLink.parentNode) {
        var brandGroup = document.createElement("div");
        brandGroup.className = "ca-nav-brand";
        var discordLink = document.createElement("a");
        discordLink.className = "ca-nav-discord";
        discordLink.href = "https://discord.gg/D7GyJVfHPM";
        discordLink.target = "_blank";
        discordLink.rel = "noopener noreferrer";
        discordLink.title = "Join our Discord";
        discordLink.setAttribute("aria-label", "Join the Naruto-Arena Discord server (opens in a new tab)");
        discordLink.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z"/></svg>';
        var patreonLink = document.createElement("a");
        patreonLink.className = "ca-nav-discord ca-nav-patreon";
        patreonLink.href = "https://www.patreon.com/cw/narenalive";
        patreonLink.target = "_blank";
        patreonLink.rel = "noopener noreferrer";
        patreonLink.title = "Support us on Patreon";
        patreonLink.setAttribute("aria-label", "Support Naruto-Arena on Patreon (opens in a new tab)");
        patreonLink.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M22.957 7.21c-.004-3.064-2.391-5.576-5.191-6.482-3.478-1.125-8.064-.962-11.384.604C2.357 3.231 1.093 7.391 1.046 11.54c-.039 3.411.302 12.396 5.369 12.46 3.765.047 4.326-4.804 6.068-7.141 1.24-1.662 2.836-2.132 4.801-2.618 3.376-.836 5.678-3.501 5.673-7.031Z"/></svg>';
        brandLink.parentNode.insertBefore(brandGroup, brandLink);
        brandGroup.appendChild(discordLink);
        brandGroup.appendChild(patreonLink);
        brandGroup.appendChild(brandLink);
      }
    }

    var accountAvatar = nav.querySelector(".ca-account-trigger .ca-nav-avatar");
    if (accountAvatar && accountAvatar.tagName !== "IMG") {
      var avatarImage = document.createElement("img");
      avatarImage.className = "ca-nav-avatar";
      avatarImage.id = "ca-nav-avatar-circle";
      avatarImage.alt = "";
      avatarImage.setAttribute("aria-hidden", "true");
      avatarImage.src = "https://i.postimg.cc/3JqVcPXm/default.png";
      try {
        var cachedAccount = window.ArenaSession && window.ArenaSession.storage
          ? JSON.parse(window.ArenaSession.storage.getItem("narutoUser") || "null")
          : null;
        if (cachedAccount && cachedAccount.avatarUrl) {
          avatarImage.src = cachedAccount.avatarUrl;
        }
      } catch (error) {}
      accountAvatar.replaceWith(avatarImage);
    }

    // Subpages keep their auth state in the DOM for index.js, but account
    // settings live in the Home account panel rather than a nav dropdown.
    var accountTrigger = nav.querySelector(".ca-account-trigger");
    var accountMenu = nav.querySelector(".ca-account-menu");
    if (accountTrigger && accountMenu) {
      var accountLink = document.createElement("a");
      accountLink.className = "ca-account-link";
      accountLink.id = accountTrigger.id;
      accountLink.href = "index.html#auth-panel";
      accountLink.setAttribute("aria-label", "Open account panel on Home");
      while (accountTrigger.firstChild) { accountLink.appendChild(accountTrigger.firstChild); }
      var caret = accountLink.querySelector(".ca-account-caret");
      if (caret) { caret.remove(); }
      var guestLabel = accountLink.querySelector(".ca-nav-guest");
      if (guestLabel) { guestLabel.textContent = "Sign in"; }
      var welcome = accountLink.querySelector(".ca-nav-welcome");
      if (welcome && welcome.firstChild && welcome.firstChild.nodeType === Node.TEXT_NODE) {
        welcome.firstChild.textContent = "";
      }
      accountTrigger.replaceWith(accountLink);
      accountMenu.hidden = true;
      accountMenu.setAttribute("inert", "");
    }

    var menuItems = Array.prototype.slice.call(navLinks.querySelectorAll(".ca-has-menu"));

    // ── Dropdown open/close ──────────────────────────────────
    function closeAll(except) {
      menuItems.forEach(function (item) {
        if (item === except) { return; }
        item.classList.remove("open");
        var t = item.querySelector(".ca-nav-toggle");
        if (t) { t.setAttribute("aria-expanded", "false"); }
      });
    }
    function openItem(item) {
      closeAll(item);
      item.classList.add("open");
      var t = item.querySelector(".ca-nav-toggle");
      if (t) { t.setAttribute("aria-expanded", "true"); }
    }
    function closeItem(item) {
      item.classList.remove("open");
      var t = item.querySelector(".ca-nav-toggle");
      if (t) { t.setAttribute("aria-expanded", "false"); }
    }

    window.rebindNavEvents = function() {
      menuItems = Array.prototype.slice.call(navLinks.querySelectorAll(".ca-has-menu"));
      menuItems.forEach(function (item) {
        var toggle = item.querySelector(".ca-nav-toggle");
        var menu = item.querySelector(".ca-nav-menu");
        if (!toggle || !menu || toggle.dataset.bound) { return; }
        toggle.dataset.bound = "true";
        var links = Array.prototype.slice.call(menu.querySelectorAll('[role="menuitem"]'));

        toggle.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (item.classList.contains("open")) { closeItem(item); }
          else { openItem(item); }
        });

        toggle.addEventListener("keydown", function (e) {
          if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openItem(item);
            if (links[0]) { links[0].focus(); }
          } else if (e.key === "Escape") {
            closeItem(item);
          }
        });

        links.forEach(function (link, idx) {
          link.addEventListener("keydown", function (e) {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              (links[idx + 1] || links[0]).focus();
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              (links[idx - 1] || links[links.length - 1]).focus();
            } else if (e.key === "Escape") {
              e.preventDefault();
              closeItem(item);
              toggle.focus();
            } else if (e.key === "Tab") {
              setTimeout(function () {
                if (!item.contains(document.activeElement)) { closeItem(item); }
              }, 0);
            }
          });
        });
      });
    };
    
    window.injectAdminNav = function() {
        if (!navLinks || document.querySelector("#admin-nav-item")) return;
        var li = document.createElement("li");
        li.className = "ca-nav-item ca-has-menu";
        li.id = "admin-nav-item";
        li.innerHTML = '<button class="ca-nav-toggle" type="button" aria-haspopup="true" aria-expanded="false" data-nav="admin.html charactereditor.html editmission.html playeraccounts.html newspost.html statistics.html">Admin Tools<span class="ca-caret" aria-hidden="true">&#9662;</span></button><ul class="ca-nav-menu" role="menu" aria-label="Admin Tools"><li role="none"><a role="menuitem" class="ca-nav-menu-link" href="admin.html">Control Panel</a></li><li role="none"><a role="menuitem" class="ca-nav-menu-link" href="charactereditor.html">Character Editor</a></li><li role="none"><a role="menuitem" class="ca-nav-menu-link" href="editmission.html">Mission Editor</a></li><li role="none"><a role="menuitem" class="ca-nav-menu-link" href="playeraccounts.html">Player Accounts</a></li><li role="none"><a role="menuitem" class="ca-nav-menu-link" href="newspost.html">News & Updates</a></li><li role="none"><a role="menuitem" class="ca-nav-menu-link" href="statistics.html">Statistics</a></li></ul>';
        navLinks.appendChild(li);
        window.rebindNavEvents();
    };

    window.injectCreatorNav = function() {
        if (!navLinks || document.querySelector("#admin-nav-item")) return;
        var li = document.createElement("li");
        li.className = "ca-nav-item";
        li.id = "admin-nav-item";
        li.innerHTML = '<a class="ca-nav-link" href="admin.html">Control Panel</a>';
        navLinks.appendChild(li);
        window.rebindNavEvents();
    };
    
    window.rebindNavEvents();

    // Close on outside click / Esc
    document.addEventListener("click", function (e) {
      if (!navLinks.contains(e.target)) { closeAll(null); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeAll(null); }
    });

    // ── Start Playing → open game in its own popup-style window ──
    var gameLink = navLinks.querySelector("[data-game-window]");
    if (gameLink) {
      gameLink.addEventListener("click", function (e) {
        var url = gameLink.getAttribute("href") || "selection.html";
        var targetWidth = 1100;
        var targetHeight = 800;
        var chromeWidth = Math.max(0, window.outerWidth - window.innerWidth);
        var chromeHeight = Math.max(0, window.outerHeight - window.innerHeight);
        var popupWidth = targetWidth + chromeWidth;
        var popupHeight = targetHeight + chromeHeight;
        var left = Math.max(0, Math.round((window.screen.width - popupWidth) / 2));
        var top = Math.max(0, Math.round((window.screen.height - popupHeight) / 2));
        var features = [
          "width=" + popupWidth,
          "height=" + popupHeight,
          "left=" + left,
          "top=" + top,
          "resizable=yes",
          "scrollbars=no"
        ].join(",");
        // The game client renders in a fixed 1100×800 stage (see style.css
        // .backgroundingame); size the popup to that natural size.
        var win = null;
        try {
          win = window.open(url, "narutoArenaGame", features);
        } catch (err) { win = null; }
        if (win) {
          // popup opened — keep the current site page where it is
          e.preventDefault();
          try {
            win.resizeTo(popupWidth, popupHeight);
            win.moveTo(left, top);
            win.focus();
          } catch (err2) {}
        }
        // if blocked (win is null), default navigation to selection.html proceeds
      });
    }

    // ── Active state by current page ─────────────────────────
    var page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (!page) { page = "index.html"; }
    navLinks.querySelectorAll("[data-nav]").forEach(function (el) {
      var matches = el.getAttribute("data-nav").toLowerCase().split(/\s+/);
      if (matches.indexOf(page) !== -1) {
        el.classList.add("active");
        var parentItem = el.closest(".ca-nav-item");
        if (parentItem) { parentItem.classList.add("is-current"); }
      }
    });

    // ── Mobile hamburger ─────────────────────────────────────
    var inner = nav.querySelector(".ca-nav-inner") || nav;
    var burger = document.createElement("button");
    burger.className = "ca-nav-burger";
    burger.type = "button";
    burger.setAttribute("aria-label", "Toggle navigation menu");
    burger.setAttribute("aria-expanded", "false");
    burger.innerHTML = '<span></span><span></span><span></span>';
    // place the burger as the first child of the nav inner row
    inner.insertBefore(burger, inner.firstChild);

    burger.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = nav.classList.toggle("ca-nav-mobile-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) { closeAll(null); }
    });
    // close mobile panel when a real link is chosen
    navLinks.addEventListener("click", function (e) {
      var link = e.target.closest("a");

    // Close on outside click / Esc
    document.addEventListener("click", function (e) {
      if (!navLinks.contains(e.target)) { closeAll(null); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeAll(null); }
    });

    // ── Start Playing → open game in its own popup-style window ──
    var gameLink = navLinks.querySelector("[data-game-window]");
    if (gameLink) {
      gameLink.addEventListener("click", function (e) {
        var isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 768;
        if (isMobile) {
          return; // Let standard direct navigation proceed on mobile
        }
        var url = gameLink.getAttribute("href") || "selection.html";
        var targetWidth = 1100;
        var targetHeight = 800;
        var chromeWidth = Math.max(0, window.outerWidth - window.innerWidth);
        var chromeHeight = Math.max(0, window.outerHeight - window.innerHeight);
        var popupWidth = targetWidth + chromeWidth;
        var popupHeight = targetHeight + chromeHeight;
        var left = Math.max(0, Math.round((window.screen.width - popupWidth) / 2));
        var top = Math.max(0, Math.round((window.screen.height - popupHeight) / 2));
        var features = [
          "width=" + popupWidth,
          "height=" + popupHeight,
          "left=" + left,
          "top=" + top,
          "resizable=yes",
          "scrollbars=no"
        ].join(",");
        // The game client renders in a fixed 1100×800 stage (see style.css
        // .backgroundingame); size the popup to that natural size.
        var win = null;
        try {
          win = window.open(url, "narutoArenaGame", features);
        } catch (err) { win = null; }
        if (win) {
          // popup opened — keep the current site page where it is
          e.preventDefault();
          try {
            win.resizeTo(popupWidth, popupHeight);
            win.moveTo(left, top);
            win.focus();
          } catch (err2) {}
        }
        // if blocked (win is null), default navigation to selection.html proceeds
      });
    }

    // ── Active state by current page ─────────────────────────
    var page = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (!page) { page = "index.html"; }
    navLinks.querySelectorAll("[data-nav]").forEach(function (el) {
      var matches = el.getAttribute("data-nav").toLowerCase().split(/\s+/);
      if (matches.indexOf(page) !== -1) {
        el.classList.add("active");
        var parentItem = el.closest(".ca-nav-item");
        if (parentItem) { parentItem.classList.add("is-current"); }
      }
    });

    // ── Mobile hamburger ─────────────────────────────────────
    var inner = nav.querySelector(".ca-nav-inner") || nav;
    var burger = document.createElement("button");
    burger.className = "ca-nav-burger";
    burger.type = "button";
    burger.setAttribute("aria-label", "Toggle navigation menu");
    burger.setAttribute("aria-expanded", "false");
    burger.innerHTML = '<span></span><span></span><span></span>';
    // place the burger as the first child of the nav inner row
    inner.insertBefore(burger, inner.firstChild);

    burger.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = nav.classList.toggle("ca-nav-mobile-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) { closeAll(null); }
    });
    // close mobile panel when a real link is chosen
    navLinks.addEventListener("click", function (e) {
      var link = e.target.closest("a");
      if (link) {
        nav.classList.remove("ca-nav-mobile-open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("ca-nav-mobile-open") &&
          !navLinks.contains(e.target) && e.target !== burger && !burger.contains(e.target)) {
        nav.classList.remove("ca-nav-mobile-open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  });
  });
})();
