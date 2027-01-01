(function () {
  "use strict";

  var PRODUCTS = window.SWXNTUN_PRODUCTS || [];
  var CATEGORIES = window.SWXNTUN_CATEGORIES || ["All"];
  var PAGE_SIZE = 12;

  var state = {
    search: "",
    category: "",
    order: "asc",
    pages: 1
  };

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

  var overlayItems = [];
  var overlayShown = 0;
  var overlayPageSize = PAGE_SIZE;
  var overlayWithThumb = false;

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

  /* ---------- Product card ---------- */

  function createCard(product, withThumb) {
    var article = document.createElement("article");
    article.className = "pcard";

    var media = document.createElement("button");
    media.type = "button";
    media.className = "pcard-media";
    media.setAttribute("aria-label", "Bilder von " + product.name + " öffnen");

    var thumb = withThumb && product.thumb ? product.thumb : null;

    if (thumb) {
      var img = document.createElement("img");
      img.src = thumb;
      img.alt = product.name;
      img.loading = "lazy";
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
    price.textContent = product.price;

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
    dialog.setAttribute("aria-label", product.name + " Galerie");

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "pcard-btn";
    closeBtn.textContent = "SCHLIESSEN";
    closeBtn.addEventListener("click", function () {
      dialog.close();
    });

    var dialogTitle = document.createElement("h2");
    dialogTitle.textContent = product.name;

    dialog.appendChild(closeBtn);
    dialog.appendChild(dialogTitle);

    var dialogImages = product.images ? product.images.slice() : [];
    if (withThumb && product.thumb) dialogImages.unshift(product.thumb);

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
      empty.textContent = "Für diesen Find wurden noch keine Bilder hochgeladen.";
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
      fragment.appendChild(createCard(product, false));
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

  function openOverlay(title, items, pageSize, withThumb) {
    overlayTitle.textContent = title;
    overlayItems = items;
    overlayPageSize = pageSize;
    overlayWithThumb = Boolean(withThumb);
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
      fragment.appendChild(createCard(product, overlayWithThumb));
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
    openOverlay("EVERYTHING FROM MY VIDEOS", all, PAGE_SIZE, true);
  });

  haulButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var haul = btn.getAttribute("data-haul");
      var items = PRODUCTS.filter(function (product) {
        return product.haul === haul;
      }).sort(bySortAsc);
      openOverlay(haul, items, 5001, false);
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

  /* ---------- Init ---------- */

  renderCategories();
  renderSort();
  render();
  openSignup();
})();
