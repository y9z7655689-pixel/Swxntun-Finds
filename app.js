(function () {
  "use strict";

  var PRODUCTS = window.SWXNTUN_PRODUCTS || [];
  var CATEGORIES = window.SWXNTUN_CATEGORIES || ["All"];
  var PAGE_SIZE = 12;

  var I18N = {
    de: {
      navLabel: "Hauptnavigation",
      langLabel: "Sprache",
      currencyLabel: "Währung",
      close: "SCHLIESSEN",
      noImages: "Für diesen Find wurden noch keine Bilder hochgeladen.",
      galleryLabel: " Galerie",
      dialogOpenPrefix: "Bilder von ",
      dialogOpenSuffix: " öffnen",
      disclaimer: "Die verlinkten Angebote stammen von externen Anbietern. Es besteht keine offizielle Markenpartnerschaft und keine Echtheitsgarantie. Preise sind ungefähre Angaben aus der Produktliste; Versand, Gebühren und Preisänderungen sind möglich.",
      signupTitle: "Nur noch ein Schritt.",
      signupText: "Registriere dich bei usfans und unterstütze unseren Service.",
      signupNote: "Mit der Nutzung der SwxntunFinds Seite stimmst du unseren Nutzungsbedingungen und Richtlinien zu.",
      gift: "Geschenk",
      couponTitle: "40% Rabatt<br>sichern",
      couponSub: "Spare maximal bei deiner Bestellung.",
      signupCta: "Jetzt anmelden",
      signupSkip: "Überspringen"
    },
    en: {
      navLabel: "Main navigation",
      langLabel: "Language",
      currencyLabel: "Currency",
      close: "CLOSE",
      noImages: "No images have been uploaded for this find yet.",
      galleryLabel: " gallery",
      dialogOpenPrefix: "Open images of ",
      dialogOpenSuffix: "",
      disclaimer: "The linked offers come from external providers. There is no official brand partnership and no guarantee of authenticity. Prices are approximate figures from the product list; shipping, fees and price changes are possible.",
      signupTitle: "Just one more step.",
      signupText: "Register with usfans and support our service.",
      signupNote: "By using the SwxntunFinds site you agree to our terms of use and guidelines.",
      gift: "Gift",
      couponTitle: "Get 40% off",
      couponSub: "Save as much as possible on your order.",
      signupCta: "Sign up now",
      signupSkip: "Skip"
    }
  };

  var CURRENCIES = {
    EUR: { symbol: "€", rate: 1 },
    USD: { symbol: "$", rate: 1.08 },
    CNY: { symbol: "¥", rate: 6.22 },
    GBP: { symbol: "£", rate: 0.85 }
  };

  var CNY_PRICES = window.SWXNTUN_CNY || {};

  var state = {
    search: "",
    category: "",
    order: "asc",
    pages: 1,
    lang: "de",
    currency: "EUR"
  };

  try {
    var savedLang = window.localStorage.getItem("swxntun-lang");
    var savedCurrency = window.localStorage.getItem("swxntun-currency");
    if (savedLang === "de" || savedLang === "en") state.lang = savedLang;
    if (CURRENCIES[savedCurrency]) state.currency = savedCurrency;
  } catch (e) {}

  var params = new URLSearchParams(window.location.search);
  state.search = params.get("search") || "";
  state.category = params.get("category") || "";
  state.order = params.get("price-order") === "desc" ? "desc" : "asc";

  var gallery = document.getElementById("gallery");
  var loadMoreWrap = document.getElementById("loadMoreWrap");
  var loadMoreBtn = document.getElementById("loadMore");
  var searchInput = document.getElementById("search");
  var categoriesEl = document.getElementById("categories");
  var sortButtons = Array.prototype.slice.call(document.querySelectorAll(".sort-btn"));
  var heroBtn = document.getElementById("heroBtn");
  var haulButtons = Array.prototype.slice.call(document.querySelectorAll(".haul"));

  var overlay = document.getElementById("overlay");
  var overlayClose = document.getElementById("overlayClose");
  var overlayTitle = document.getElementById("overlayTitle");
  var overlayGrid = document.getElementById("overlayGrid");
  var overlayLoadWrap = document.getElementById("overlayLoadWrap");
  var overlayLoadBtn = document.getElementById("overlayLoadMore");

  var signup = document.getElementById("signup");
  var signupSheet = document.getElementById("signupSheet");
  var signupSkip = document.getElementById("signupSkip");
  var signupCta = document.getElementById("signupCta");

  var langSelect = document.getElementById("langSelect");
  var currencySelect = document.getElementById("currencySelect");

  var overlayItems = [];
  var overlayShown = 0;
  var overlayPageSize = PAGE_SIZE;

  /* ---------- Data helpers ---------- */

  function bySortAsc(a, b) {
    if (a.sort !== b.sort) return a.sort - b.sort;
    return a.order - b.order;
  }

  function getFiltered() {
    var query = state.search.trim().toLowerCase();
    var category = state.category.trim().toLowerCase();

    var list = PRODUCTS.filter(function (product) {
      var matchesQuery = !query || product.name.toLowerCase().indexOf(query) !== -1;
      var matchesCategory = !category || product.category.toLowerCase().indexOf(category) !== -1;
      return matchesQuery && matchesCategory;
    });

    list.sort(function (a, b) {
      if (a.sort !== b.sort) {
        return state.order === "desc" ? b.sort - a.sort : a.sort - b.sort;
      }
      return a.order - b.order;
    });

    return list;
  }

  /* ---------- Language and currency ---------- */

  function t(key) {
    return I18N[state.lang][key];
  }

  function productId(product) {
    var match = /product\/\d+\/(\d+)/.exec(product.url);
    return match ? match[1] : "";
  }

  function formatPrice(product) {
    var eur = Number(product.sort) || 0;
    var currency = CURRENCIES[state.currency] || CURRENCIES.EUR;
    var value = eur * currency.rate;
    if (state.currency === "CNY") {
      var cny = CNY_PRICES[productId(product)];
      if (typeof cny === "number") value = cny;
    }
    var fixed = value.toFixed(2);
    if (state.lang === "de") return fixed.replace(".", ",") + " " + currency.symbol;
    return currency.symbol + fixed;
  }

  function applyI18n() {
    document.documentElement.lang = state.lang;
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute("data-i18n"));
    }
    var htmlNodes = document.querySelectorAll("[data-i18n-html]");
    for (var j = 0; j < htmlNodes.length; j++) {
      htmlNodes[j].innerHTML = t(htmlNodes[j].getAttribute("data-i18n-html"));
    }
    var ariaNodes = document.querySelectorAll("[data-i18n-aria]");
    for (var k = 0; k < ariaNodes.length; k++) {
      ariaNodes[k].setAttribute("aria-label", t(ariaNodes[k].getAttribute("data-i18n-aria")));
    }
  }

  /* ---------- Product card ---------- */

  function createCard(product) {
    var article = document.createElement("article");
    article.className = "pcard";

    var media = document.createElement("button");
    media.type = "button";
    media.className = "pcard-media";
    media.setAttribute("aria-label", t("dialogOpenPrefix") + product.name + t("dialogOpenSuffix"));

    var thumb = product.thumb || null;

    if (thumb) {
      var img = document.createElement("img");
      img.src = thumb;
      img.alt = product.name;
      img.loading = "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      media.appendChild(img);
    } else {
      var placeholder = document.createElement("span");
      placeholder.className = "pcard-placeholder";
      placeholder.appendChild(document.createTextNode("SWXNTUN"));
      var brand = document.createElement("span");
      brand.textContent = "FINDS.";
      placeholder.appendChild(brand);
      media.appendChild(placeholder);
    }

    var body = document.createElement("div");
    body.className = "pcard-body";

    var cat = document.createElement("div");
    cat.className = "pcard-cat";
    cat.textContent = product.category;

    var name = document.createElement("h3");
    name.className = "pcard-name";
    name.textContent = product.name;

    var price = document.createElement("p");
    price.className = "pcard-price";
    price.textContent = formatPrice(product);

    var actions = document.createElement("div");
    actions.className = "pcard-actions";

    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "pcard-btn";
    copyBtn.textContent = "COPY LINK";

    var copyTimer = null;
    copyBtn.addEventListener("click", function () {
      function reset() {
        clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          copyBtn.textContent = "COPY LINK";
        }, 2000);
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(product.url).then(function () {
          copyBtn.textContent = "COPIED";
          reset();
        }, function () {
          copyBtn.textContent = "COPY FAILED";
          reset();
        });
      } else {
        copyBtn.textContent = "COPY FAILED";
        reset();
      }
    });

    var viewLink = document.createElement("a");
    viewLink.className = "pcard-btn pcard-view";
    viewLink.href = product.url;
    viewLink.target = "_blank";
    viewLink.rel = "noopener noreferrer sponsored";
    viewLink.textContent = "VIEW PRODUCT";

    actions.appendChild(copyBtn);
    actions.appendChild(viewLink);

    body.appendChild(cat);
    body.appendChild(name);
    body.appendChild(price);
    body.appendChild(actions);

    var dialog = document.createElement("dialog");
    dialog.className = "pcard-dialog";
    dialog.setAttribute("aria-label", product.name + t("galleryLabel"));

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "pcard-btn";
    closeBtn.textContent = t("close");
    closeBtn.addEventListener("click", function () {
      dialog.close();
    });

    var dialogTitle = document.createElement("h2");
    dialogTitle.textContent = product.name;

    dialog.appendChild(closeBtn);
    dialog.appendChild(dialogTitle);

    var dialogImages = product.images ? product.images.slice() : [];

    if (dialogImages.length) {
      dialogImages.forEach(function (src, index) {
        var galleryImg = document.createElement("img");
        galleryImg.src = src;
        galleryImg.alt = product.name + " – Bild " + (index + 1);
        galleryImg.loading = "lazy";
        galleryImg.decoding = "async";
        galleryImg.referrerPolicy = "no-referrer";
        dialog.appendChild(galleryImg);
      });
    } else {
      var empty = document.createElement("p");
      empty.textContent = t("noImages");
      dialog.appendChild(empty);
    }

    var dialogLink = document.createElement("a");
    dialogLink.className = "pcard-btn pcard-view";
    dialogLink.href = product.url;
    dialogLink.target = "_blank";
    dialogLink.rel = "noopener noreferrer sponsored";
    dialogLink.textContent = "VIEW PRODUCT";
    dialog.appendChild(dialogLink);

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", function () {
      media.focus();
    });
    media.addEventListener("click", function () {
      dialog.showModal();
    });

    article.appendChild(media);
    article.appendChild(body);
    article.appendChild(dialog);

    return article;
  }

  /* ---------- Main gallery ---------- */

  function renderCategories() {
    categoriesEl.innerHTML = "";
    CATEGORIES.forEach(function (category) {
      var value = category === "All" ? "" : category;
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = category;
      chip.setAttribute("aria-pressed", state.category.toLowerCase() === value.toLowerCase() ? "true" : "false");
      if (state.category.toLowerCase() === value.toLowerCase()) chip.classList.add("active");
      chip.addEventListener("click", function () {
        state.category = value;
        state.pages = 1;
        renderCategories();
        render();
        syncUrl();
      });
      categoriesEl.appendChild(chip);
    });
  }

  function renderSort() {
    sortButtons.forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-order") === state.order);
    });
  }

  function render() {
    var list = getFiltered();
    var max = state.pages * PAGE_SIZE;

    gallery.innerHTML = "";
    var fragment = document.createDocumentFragment();
    list.slice(0, max).forEach(function (product) {
      fragment.appendChild(createCard(product));
    });
    gallery.appendChild(fragment);

    loadMoreWrap.hidden = list.length <= max;
  }

  function syncUrl() {
    var next = new URLSearchParams();
    if (state.search) next.set("search", state.search);
    if (state.category) next.set("category", state.category);
    if (state.order !== "asc") next.set("price-order", state.order);

    var query = next.toString();
    var url = window.location.pathname + (query ? "?" + query : "") + window.location.hash;
    window.history.replaceState(null, "", url);
  }

  /* ---------- Overlay ---------- */

  function openOverlay(title, items, pageSize) {
    overlayTitle.textContent = title;
    overlayItems = items;
    overlayPageSize = pageSize;
    overlayShown = Math.min(pageSize, items.length);
    renderOverlay();
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    overlayClose.focus();
  }

  function renderOverlay() {
    overlayGrid.innerHTML = "";
    var fragment = document.createDocumentFragment();
    overlayItems.slice(0, overlayShown).forEach(function (product) {
      fragment.appendChild(createCard(product));
    });
    overlayGrid.appendChild(fragment);
    overlayLoadWrap.hidden = overlayShown >= overlayItems.length;
  }

  function closeOverlay() {
    overlay.hidden = true;
    document.body.style.overflow = "";
  }

  /* ---------- Sign-up popup ---------- */

  function openSignup() {
    signup.hidden = false;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        signup.classList.add("show");
      });
    });
    signupSheet.focus();
  }

  function closeSignup() {
    if (signup.hidden) return;
    signup.classList.remove("show");
    window.setTimeout(function () {
      signup.hidden = true;
      if (overlay.hidden) document.body.style.overflow = "";
    }, 320);
  }

  /* ---------- Events ---------- */

  searchInput.value = state.search;
  searchInput.addEventListener("input", function () {
    state.search = searchInput.value;
    state.pages = 1;
    render();
    syncUrl();
  });

  sortButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.order = btn.getAttribute("data-order");
      state.pages = 1;
      renderSort();
      render();
      syncUrl();
    });
  });

  loadMoreBtn.addEventListener("click", function () {
    state.pages += 1;
    render();
  });

  heroBtn.addEventListener("click", function () {
    var all = PRODUCTS.slice().sort(bySortAsc);
    openOverlay("EVERYTHING FROM MY VIDEOS", all, PAGE_SIZE);
  });

  haulButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var haul = btn.getAttribute("data-haul");
      var items = PRODUCTS.filter(function (product) {
        return product.haul === haul;
      }).sort(bySortAsc);
      openOverlay(haul, items, 5001);
    });
  });

  overlayLoadBtn.addEventListener("click", function () {
    overlayShown += overlayPageSize;
    renderOverlay();
  });

  overlayClose.addEventListener("click", closeOverlay);

  overlay.addEventListener("click", function (event) {
    if (event.target.hasAttribute("data-close")) closeOverlay();
  });

  signupSkip.addEventListener("click", closeSignup);

  signupCta.addEventListener("click", function () {
    closeSignup();
  });

  signup.addEventListener("click", function (event) {
    if (event.target.hasAttribute("data-signup-close")) closeSignup();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (!signup.hidden) {
      closeSignup();
      return;
    }
    if (!overlay.hidden) closeOverlay();
  });

  langSelect.value = state.lang;
  langSelect.addEventListener("change", function () {
    state.lang = langSelect.value === "en" ? "en" : "de";
    try {
      window.localStorage.setItem("swxntun-lang", state.lang);
    } catch (e) {}
    applyI18n();
    render();
    if (!overlay.hidden) renderOverlay();
  });

  currencySelect.value = state.currency;
  currencySelect.addEventListener("change", function () {
    state.currency = CURRENCIES[currencySelect.value] ? currencySelect.value : "EUR";
    try {
      window.localStorage.setItem("swxntun-currency", state.currency);
    } catch (e) {}
    render();
    if (!overlay.hidden) renderOverlay();
  });

  /* ---------- Init ---------- */

  applyI18n();
  renderCategories();
  renderSort();
  render();
  openSignup();
})();
