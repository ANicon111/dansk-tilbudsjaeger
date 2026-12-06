const CATEGORY_PREVIEW_LIMIT = 6;
const isHttpOrigin = window.location.protocol === "http:" || window.location.protocol === "https:";

const AVAILABLE_LANGUAGES = [
    { code: "da", native: "Dansk" },
    { code: "en", native: "English" },
    { code: "de", native: "Deutsch" },
    { code: "fr", native: "Français" },
    { code: "ro", native: "Română" },
    { code: "sv", native: "Svenska" },
    { code: "nb", native: "Norsk (Bokmål)" },
    { code: "pl", native: "Polski" },
];

const KEYWORD_UNITS = ["g", "kg", "ml", "cl", "dl", "l", "piece"];

let expandedCategoryByBrand = loadExpandedCategories();
let filteredIdsByBrandAndCategory = {};
let sortedProductsByBrand = {};
let selectedBrand = null;
let globalProductFilter = [];
let postRenderCallbacks = [];
let deferredInstallPrompt = null;
let isStandalonePwa = false;

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function escapeJsAttr(value) {
    return escapeHtml(String(value ?? "").replaceAll("\\", "\\\\").replaceAll("'", "\\'"));
}

function loadExpandedCategories() {
    const parsed = safeGetJsonStorage(STORAGE_KEY_EXPANDED_CATEGORIES, {});
    return parsed && typeof parsed === "object" ? parsed : {};
}

function saveExpandedCategories() {
    safeSetStorage(STORAGE_KEY_EXPANDED_CATEGORIES, JSON.stringify(expandedCategoryByBrand));
}

function isBrandStale(brand) {
    if (brand.forceNextReload) return true;
    const lastUpdate = safeGetJsonStorage(STORAGE_KEY_BRAND_LAST_UPDATE(brand.id()), null);
    if (lastUpdate == null) return true;
    const cutoff = new Date();
    cutoff.setMinutes(cutoff.getMinutes() - brand.settings.updatePeriodMinutes);
    return cutoff.toISOString() > lastUpdate;
}

function imageCrop(ic) {
    if (ic == null) return "";
    let [w, h, t, r, b, l] = ic;
    const square = Math.max(w - r - l, h - t - b);
    const deltaW = square + r + l - w;
    const deltaH = square + t + b - h;
    l -= deltaW / 2;
    r -= deltaW / 2;
    t -= deltaH / 2;
    b -= deltaH / 2;
    if (l + square > w) { l = w - square; r = 0; }
    if (t + square > h) { t = h - square; b = 0; }
    if (r + square > w) { r = w - square; l = 0; }
    if (b + square > h) { b = h - square; t = 0; }
    const scale = 100 / square;
    return `style="width:${w * scale}%; height:${h * scale}%; margin:${-t * scale}% ${-r * scale}% ${-b * scale}% ${-l * scale}%;"`;
}

/**
 * @param {string} id product id
 * @param {string | null} [category] optional category label for flat view
 */
function productHtml(id, category = null) {
    const prod = products[id];
    if (!prod) return "";
    const nowIso = new Date().toISOString();
    const available = !prod.sd || (prod.sd <= nowIso && nowIso <= (prod.ed ?? nowIso));
    const sizeGuess = prod.ls < 0;
    const endDate = prod.ed?.split("T")[0];
    const startDate = prod.sd ? prod.sd.split("T")[0] : "";
    const userMatch = findMatchingKeyword(prod)?.isUser;
    const brand = getBrandById(prod.b);
    const kwTitle = userMatch
        ? (lang.keywordEdit ?? "Edit custom keyword")
        : (lang.keywordAdd ?? "Add custom keyword");

    const safeIdAttr = escapeHtml(id);
    const safeIdJs = escapeJsAttr(id);

    return `
        <article class="prod" id="${safeIdAttr}" data-value="${prod.v}">
            <div class="prodImage" style="${brandBackground(brand)}" onclick="zoomImage('${safeIdJs}')"${prod.i == null ? ' data-disabled="true"' : ""}>
                <img class="prodImageImage" ${imageCrop(prod.ic)} src="${escapeHtml(prod.i ?? assets.placeholderProduct)}" alt="${escapeHtml(prod.n)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="onErrorImage('${safeIdJs}');">
            </div>
            <div class="prodText">
                <div class="prodHeader">
                    <h2 class="prodName">${escapeHtml(prod.n)}</h2>
                    <button type="button" class="prodKeywordBtn${userMatch ? " is-custom" : ""}" title="${escapeHtml(kwTitle)}" aria-label="${escapeHtml(kwTitle)}" onclick="openKeywordModal('${safeIdJs}')">${userMatch ? "★" : "+"}</button>
                </div>
                <div class="prodPriceRow">
                    <span class="prodPrice">${prod.p ?? "—"} ${lang.dkk}</span>
                    ${prod.op ? `<span class="prodOldPrice">${prod.op} ${lang.dkk}</span>` : ""}
                </div>
                <p class="prodMeta">
                    ${category != null ? `<span>${escapeHtml(lang.categories[category] ?? category)}</span><span aria-hidden="true"> · </span>` : ""}
                    <span>${sizeGuess ? `~${-prod.ls}` : prod.ls}${prod.us != null ? `–${prod.us}` : ""} ${escapeHtml(prod.u)}</span>
                    <span aria-hidden="true"> · </span>
                    <span class="prodPricePerUnit">${lang.pricePerUnit(prod.lpu, prod.upu, unitToSI(prod.u))}</span>
                </p>
                ${prod.sn ? `<p class="prodStore">${escapeHtml(prod.sn)}</p>` : ""}
                ${startDate ? `<p class="prodAvailability${available ? "" : " is-unavailable"}">${lang.availableFromTo(startDate, endDate)}</p>` : ""}
                ${prod.st ? `<p class="prodStock">${lang.stockCount(prod.st)}</p>` : ""}
            </div>
        </article>
    `;
}

function getFilteredCategoryIds(brandId, category) {
    const rawList = productIdsByBrandAndCategory[brandId]?.[category];
    if (!rawList || rawList.length === 0) return [];
    let list = rawList.filter(id => products[id] != null);
    if (globalProductFilter.length > 0) {
        list = list.filter(id =>
            globalProductFilter.some(kw => productSearchString(products[id]).includes(kw.toLowerCase()))
        );
    }
    list.sort((a, b) => (products[b].v ?? 0) - (products[a].v ?? 0));
    return list;
}

/**
 * Renders a category section with a single-row preview when collapsed and lazy full rendering when expanded.
 */
function categoryHtml(brandId, category, idList, isExpanded) {
    const catDomId = categoryId(brandId, category);
    const label = lang.categories[category] ?? category;
    const visibleIds = isExpanded ? idList : idList.slice(0, CATEGORY_PREVIEW_LIMIT);
    const isFullyRendered = visibleIds.length >= idList.length;
    const bodyHtml = visibleIds.map(pid => productHtml(pid)).join("");
    const safeBrandJs = escapeJsAttr(brandId);
    const safeCatJs = escapeJsAttr(category);
    return `
        <section class="cat${isExpanded ? " is-expanded" : ""}" id="${escapeHtml(catDomId)}" data-brand="${escapeHtml(brandId)}" data-category="${escapeHtml(category)}">
            <button type="button" class="catHeader" aria-expanded="${isExpanded}" onclick="toggleCategory('${safeBrandJs}', '${safeCatJs}')">
                <span class="catHeaderMain">
                    <span class="catArrow" aria-hidden="true"></span>
                    <span class="catTitle">${escapeHtml(label)}</span>
                </span>
                <span class="catCount">${idList.length}</span>
            </button>
            <div class="catList" data-rendered="${isFullyRendered}" data-rendered-count="${visibleIds.length}">${bodyHtml}</div>
        </section>
    `;
}

/**
 * Toggles a category within a single brand without affecting any other brand's state or forcing reflows.
 */
function toggleCategory(brandId, category) {
    const prevCategory = expandedCategoryByBrand[brandId] ?? null;
    const nextCategory = prevCategory === category ? null : category;

    if (prevCategory != null && prevCategory !== nextCategory) {
        setCategoryExpandedDom(brandId, prevCategory, false);
    }
    if (nextCategory != null) {
        setCategoryExpandedDom(brandId, nextCategory, true);
    } else if (prevCategory != null) {
        setCategoryExpandedDom(brandId, prevCategory, false);
    }

    expandedCategoryByBrand[brandId] = nextCategory;
    saveExpandedCategories();
}

function setCategoryExpandedDom(brandId, category, expanded) {
    const catElem = document.getElementById(categoryId(brandId, category));
    if (!catElem) return;
    const header = catElem.querySelector(".catHeader");
    const list = catElem.querySelector(".catList");
    catElem.classList.toggle("is-expanded", expanded);
    header?.setAttribute("aria-expanded", String(expanded));
    if (!list) return;

    if (expanded && list.dataset.rendered !== "true") {
        const ids = filteredIdsByBrandAndCategory[brandId]?.[category] ?? getFilteredCategoryIds(brandId, category);
        const alreadyRendered = Number(list.dataset.renderedCount ?? 0);
        if (alreadyRendered > 0 && alreadyRendered <= ids.length) {
            list.insertAdjacentHTML("beforeend", ids.slice(alreadyRendered).map(pid => productHtml(pid)).join(""));
        } else {
            list.innerHTML = ids.map(pid => productHtml(pid)).join("");
        }
        list.dataset.rendered = "true";
        list.dataset.renderedCount = String(ids.length);
    }
}

/**
 * @param {Brand} brand
 */
function brandBackground(brand) {
    const [r, g, b] = brand?.accentColor ?? [100, 100, 100];
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b);
    return `color:${luminance > 150 ? "#111315" : "#ffffff"};background-color:rgb(${r}, ${g}, ${b});`;
}

function isBrandAccentLight(brand) {
    const [r, g, b] = brand?.accentColor ?? [100, 100, 100];
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150;
}

/**
 * @param {Brand} brand
 */
function loadingBrandHtml(brand) {
    const loyaltyHtml = brand.loyaltyHtml();
    const brandId = brand.id();
    const invertClass = isBrandAccentLight(brand) ? " is-dark-icon" : "";
    const showInstall = isHttpOrigin && !isStandalonePwa && (deferredInstallPrompt != null || isIOSDevice());
    return `
        <header class="brandTitle" style="${brandBackground(brand)}">
            <h1 class="brandTitleText">${brand.name}</h1>
            <div class="titleButtons">
                ${showInstall ? `<button type="button" class="titleActionBtn pwaInstallTrigger" onclick="triggerPwaInstall()" title="${escapeHtml(lang.installApp ?? "Install app")}">${escapeHtml(lang.installShort ?? "Install")}</button>` : ""}
                <button type="button" class="titleIconBtn" title="${escapeHtml(lang.selectLanguage)}" aria-label="${escapeHtml(lang.selectLanguage)}" onclick="openLanguageMenu()">
                    <img class="titleButton${invertClass}" src="../assets/language.webp" alt="">
                </button>
                <button type="button" class="titleIconBtn" title="${escapeHtml(lang.helpTitle(brand.name))}" aria-label="${escapeHtml(lang.helpTitle(brand.name))}" onclick="openHelp('${brandId}')">
                    <img class="titleButton${invertClass}" src="../assets/help.webp" alt="">
                </button>
                <button type="button" class="titleIconBtn" title="${escapeHtml(lang.settingsTitle(brand.name))}" aria-label="${escapeHtml(lang.settingsTitle(brand.name))}" onclick="openSettings('${brandId}')">
                    <img class="titleButton${invertClass}" src="../assets/configure.webp" alt="">
                </button>
            </div>
        </header>
        <form class="filter" onsubmit="event.preventDefault(); applyProductFilter('${brandId}');">
            <label class="filterLabel" for="${brandId}-filter">${escapeHtml(lang.productKeywords)}</label>
            <div class="filterRow">
                <input id="${brandId}-filter" class="globalProductFilter" type="search" value="${escapeHtml(globalProductFilter.join(", "))}" placeholder="${escapeHtml(lang.keywordsPlaceholder)}">
                <button type="submit" class="filterButton" style="${brandBackground(brand)}">${escapeHtml(lang.apply)}</button>
            </div>
        </form>
        ${loyaltyHtml != null ? `<div class="brandLoyalty">${loyaltyHtml}</div>` : ""}
        <div id="${brandId}-messages" class="brandMessages"></div>
        <div id="${brandId}-list" class="brandList"><p class="brandLoading">${escapeHtml(brand.settings.enabled ? lang.loading : lang.disabled)}</p></div>
    `;
}

function renderBrandList(brand) {
    const brandId = brand.id();
    const brandList = document.getElementById(`${brandId}-list`);
    if (!brandList) return;
    if (!brand.settings.enabled) {
        brandList.innerHTML = `<p class="brandLoading">${escapeHtml(lang.disabled)}</p>`;
        return;
    }

    if (brand.settings.groupProducts === false) {
        const allProductsList = [];
        for (const category of categories) {
            for (const id of getFilteredCategoryIds(brandId, category)) {
                allProductsList.push({ id, category });
            }
        }
        allProductsList.sort((a, b) => (products[b.id].v ?? 0) - (products[a.id].v ?? 0));
        sortedProductsByBrand[brandId] = allProductsList;

        if (allProductsList.length === 0) {
            brandList.innerHTML = `<p class="brandEmpty">${escapeHtml(lang.nothingFound)}</p>`;
            return;
        }
        const productsHtml = allProductsList.map(item => productHtml(item.id, item.category)).join("");
        brandList.innerHTML = `
            <section class="cat cat-flat is-expanded" id="${categoryId(brandId, "all-products")}">
                <div class="catHeader catHeader-static">
                    <span class="catTitle">${escapeHtml(lang.allProducts ?? "All products")}</span>
                    <span class="catCount">${allProductsList.length}</span>
                </div>
                <div class="catList">${productsHtml}</div>
            </section>
        `;
        return;
    }

    delete sortedProductsByBrand[brandId];
    filteredIdsByBrandAndCategory[brandId] = {};
    const nonEmptyCategories = [];
    for (const category of categories) {
        const ids = getFilteredCategoryIds(brandId, category);
        if (ids.length > 0) {
            filteredIdsByBrandAndCategory[brandId][category] = ids;
            nonEmptyCategories.push(category);
        }
    }

    if (nonEmptyCategories.length === 0) {
        brandList.innerHTML = `<p class="brandEmpty">${escapeHtml(lang.nothingFound)}</p>`;
        return;
    }

    const savedOpen = expandedCategoryByBrand[brandId];
    const activeCat = savedOpen && nonEmptyCategories.includes(savedOpen) ? savedOpen : null;
    if (savedOpen && activeCat == null) {
        expandedCategoryByBrand[brandId] = null;
        saveExpandedCategories();
    }

    brandList.innerHTML = nonEmptyCategories
        .map(cat => categoryHtml(brandId, cat, filteredIdsByBrandAndCategory[brandId][cat], cat === activeCat))
        .join("");
}

/**
 * @param {Brand} brand
 */
async function loadBrand(brand) {
    if (!brand.settings.enabled) {
        renderBrandList(brand);
        return;
    }
    const brandId = brand.id();

    if (isBrandStale(brand)) {
        brand.forceNextReload = false;
        clearMessages(brandId);

        if (!navigator.onLine && productIdsByBrandAndCategory[brandId] != null) {
            renderBrandList(brand);
            return;
        }

        Object.values(productIdsByBrandAndCategory[brandId] ?? {}).forEach(cat => cat.forEach(id => delete products[id]));
        delete productIdsByBrandAndCategory[brandId];

        const ok = await brand.fetch();
        if (ok === true) {
            safeSetStorage(STORAGE_KEY_BRAND_LAST_UPDATE(brandId), JSON.stringify(new Date().toISOString()));
        } else {
            safeRemoveStorage(STORAGE_KEY_BRAND_LAST_UPDATE(brandId));
        }
        safeSetStorage(STORAGE_KEY_PRODUCTS, JSON.stringify(products));
        safeSetStorage(STORAGE_KEY_PRODUCT_IDS, JSON.stringify(productIdsByBrandAndCategory));
    }

    renderBrandList(brand);
}

/**
 * @param {string} id
 */
function selectBrand(id) {
    if (!supportedBrands.has(id)) {
        id = supportedBrands.keys().next().value;
    }
    if (selectedBrand != null) {
        if (id === selectedBrand) {
            document.getElementById(id)?.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        const prevPanel = document.getElementById(selectedBrand);
        const prevBtn = document.getElementById(`${selectedBrand}-button`);
        prevPanel?.classList.remove("is-active");
        if (prevBtn) {
            prevBtn.removeAttribute("style");
            prevBtn.classList.remove("is-active");
            prevBtn.setAttribute("aria-selected", "false");
        }
    }

    const brand = getBrandById(id);
    const panel = document.getElementById(id);
    const btn = document.getElementById(`${id}-button`);

    if (panel) panel.classList.add("is-active");
    if (btn) {
        btn.setAttribute("style", brandBackground(brand));
        btn.classList.add("is-active");
        btn.setAttribute("aria-selected", "true");
    }

    selectedBrand = id;
    safeSetStorage(STORAGE_KEY_SELECTED_BRAND, selectedBrand);

    if (panel && isBrandStale(brand) && panel.dataset.loading !== "true") {
        panel.dataset.loading = "true";
        panel.innerHTML = loadingBrandHtml(brand);
        emptyCallbackQueue();
        loadBrand(brand).finally(() => { panel.dataset.loading = "false"; });
    }
}

function updateBrandSelectorLayout() {
    const selector = document.getElementById("brandSelector");
    const count = selector?.children.length ?? 0;
    if (!count) return;
    const style = getComputedStyle(selector);
    const gap = parseFloat(style.columnGap) || 0;
    const available = selector.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const minBtnWidth = 4.5 * rootFontSize;
    const maxPerRow = Math.max(1, Math.floor((available + gap) / (minBtnWidth + gap)));
    const rows = Math.ceil(count / maxPerRow);
    selector.style.setProperty("--brand-cols", String(Math.ceil(count / rows)));
}

function selectNextBrand() {
    const ids = [...supportedBrands.keys()];
    selectBrand(ids[(ids.indexOf(selectedBrand) + 1) % ids.length]);
}

function selectPreviousBrand() {
    const ids = [...supportedBrands.keys()];
    selectBrand(ids[(ids.length + ids.indexOf(selectedBrand) - 1) % ids.length]);
}

function zoomImage(productId) {
    const prod = products[productId];
    if (prod?.i != null) {
        const zoom = document.getElementById("zoom");
        zoom.src = prod.zi ?? prod.i;
        zoom.alt = prod.n ?? "";
        zoom.style.display = "block";
    }
}

function closeZoomImage() {
    const zoom = document.getElementById("zoom");
    if (zoom) zoom.style.display = "";
}

function addMessage(brandId, message) {
    const el = document.getElementById(`${brandId}-messages`);
    if (el) el.innerHTML += `<p class="brandMessage" role="status"><span class="msgBadge">${escapeHtml(lang.infoPrefix ?? "Info")}</span> ${message}</p>`;
}

function addWarning(brandId, warning) {
    const el = document.getElementById(`${brandId}-messages`);
    if (el) el.innerHTML += `<p class="brandWarning" role="alert"><span class="msgBadge">${escapeHtml(lang.warningPrefix)}</span> ${warning}</p>`;
}

function addError(brandId, error) {
    const el = document.getElementById(`${brandId}-messages`);
    if (el) el.innerHTML += `<p class="brandError" role="alert"><span class="msgBadge">${escapeHtml(lang.errorPrefix)}</span> ${error}</p>`;
}

function clearMessages(brandId) {
    const el = document.getElementById(`${brandId}-messages`);
    if (el) el.innerHTML = "";
}

function openSettings(brandId) {
    const brand = getBrandById(brandId);
    const brandSettings = document.getElementById("brandSettings");
    brandSettings.innerHTML = brand.settingsHtml();
    brandSettings.style.display = "flex";
}

async function applyAndCloseSettings(brandId) {
    const brand = getBrandById(brandId);
    if (brand.setSettings()) {
        document.getElementById(brandId).innerHTML = loadingBrandHtml(brand);
        document.getElementById("brandSettings").style.display = "";
        await loadBrand(brand);
        emptyCallbackQueue();
    }
}

function openHelp(brandId) {
    const brand = getBrandById(brandId);
    const brandHelp = document.getElementById("brandHelp");
    brandHelp.innerHTML = brand.helpHtml();
    brandHelp.style.display = "flex";
}

function closeHelp() {
    const brandHelp = document.getElementById("brandHelp");
    if (brandHelp) brandHelp.style.display = "";
}

function ensureKeywordModal() {
    let modal = document.getElementById("keywordModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "keywordModal";
        modal.onclick = closeKeywordModal;
        document.getElementById("pseudoBody").appendChild(modal);
    }
    return modal;
}

function openKeywordModal(productId) {
    const prod = products[productId];
    if (!prod) return;
    const match = findMatchingKeyword(prod);
    const isExistingUser = Boolean(match?.isUser);
    const initialTerm = isExistingUser ? match.term : suggestKeywordFromTitle(prod.n);
    const initialCategory = isExistingUser ? match.entry.category : (prod.c ?? "misc");
    const initialUnit = isExistingUser ? match.entry.unit : (KEYWORD_UNITS.includes(prod.u) ? prod.u : "g");
    const initialSize = isExistingUser
        ? match.entry.sizeGuess
        : Math.abs(Number(prod.ls)) || (initialUnit === "piece" ? 1 : 500);
    const initialCombined = isExistingUser ? match.entry.combined : true;

    const categoryOptions = categories.map(c =>
        `<option value="${c}"${c === initialCategory ? " selected" : ""}>${escapeHtml(lang.categories[c] ?? c)}</option>`
    ).join("");
    const unitOptions = KEYWORD_UNITS.map(u =>
        `<option value="${u}"${u === initialUnit ? " selected" : ""}>${escapeHtml(u)}</option>`
    ).join("");

    const modal = ensureKeywordModal();
    modal.innerHTML = `
        <div class="fullScreenContainer" onclick="event.stopPropagation();">
            <h2 class="sallingSettingsTitle">${escapeHtml(isExistingUser ? (lang.keywordEdit ?? "Edit Custom Keyword") : (lang.keywordAdd ?? "Add Custom Keyword"))}</h2>
            <p class="modalSubtitle">${escapeHtml(prod.n)}</p>
            <form id="keywordForm" onsubmit="event.preventDefault(); submitKeywordForm('${escapeJsAttr(isExistingUser ? match.term : "")}');">
                <div class="settingRow">
                    <label for="kw-term">${escapeHtml(lang.keywordTerm ?? "Keyword")}</label>
                    <input id="kw-term" type="text" required value="${escapeHtml(initialTerm)}">
                </div>
                <div class="settingRow">
                    <label for="kw-category">${escapeHtml(lang.keywordCategory ?? "Category")}</label>
                    <select id="kw-category">${categoryOptions}</select>
                </div>
                <div class="settingRowGrid">
                    <div class="settingRow">
                        <label for="kw-size">${escapeHtml(lang.keywordSize ?? "Default size")}</label>
                        <input id="kw-size" type="number" step="any" min="0.01" required value="${initialSize}">
                    </div>
                    <div class="settingRow">
                        <label for="kw-unit">${escapeHtml(lang.keywordUnit ?? "Unit")}</label>
                        <select id="kw-unit">${unitOptions}</select>
                    </div>
                </div>
                <div class="settingRow checkboxRow">
                    <label class="settingLabelCheckbox">
                        <input id="kw-combined" type="checkbox"${initialCombined ? " checked" : ""}>
                        <span>${escapeHtml(lang.keywordCombined ?? "Match inside compound words")}</span>
                    </label>
                </div>
                <div class="settingActions">
                    ${isExistingUser ? `<button type="button" class="settingsDangerBtn" onclick="removeCustomKeyword('${escapeJsAttr(match.term)}')">${escapeHtml(lang.keywordRemove ?? "Remove")}</button>` : ""}
                    <button type="button" class="settingsSecondaryBtn" onclick="closeKeywordModal()">${escapeHtml(lang.close)}</button>
                    <button type="submit" class="settingsApplyBtn">${escapeHtml(lang.keywordSave ?? lang.apply)}</button>
                </div>
            </form>
        </div>
    `;
    modal.style.display = "flex";
    document.getElementById("kw-term")?.focus();
}

function closeKeywordModal() {
    const modal = document.getElementById("keywordModal");
    if (modal) modal.style.display = "";
}

function submitKeywordForm(previousTerm) {
    const term = document.getElementById("kw-term")?.value.trim().toLowerCase();
    const category = document.getElementById("kw-category")?.value;
    const sizeGuess = parseFloat(document.getElementById("kw-size")?.value);
    const unit = document.getElementById("kw-unit")?.value;
    const combined = document.getElementById("kw-combined")?.checked ?? true;
    if (!term || !category || !(sizeGuess > 0)) return;

    if (previousTerm && previousTerm !== term) {
        deleteUserKeyword(previousTerm);
    }
    saveUserKeyword(term, category, sizeGuess, unit, combined);
    reclassifyAllProducts();
    for (const brand of supportedBrands.values()) {
        renderBrandList(brand);
    }
    closeKeywordModal();
}

function removeCustomKeyword(term) {
    if (!deleteUserKeyword(term)) return;
    reclassifyAllProducts();
    for (const brand of supportedBrands.values()) {
        renderBrandList(brand);
    }
    closeKeywordModal();
}

function openLanguageMenu() {
    const optionsHtml = AVAILABLE_LANGUAGES.map(l => `
        <button type="button" class="langOptionBtn${l.code === lang.currentLangCode ? " is-current" : ""}" onclick="switchLanguage('${l.code}')">
            ${escapeHtml(l.native)}
        </button>
    `).join("");

    const langMenu = document.getElementById("langMenu");
    langMenu.innerHTML = `
        <div class="fullScreenContainer" onclick="event.stopPropagation();">
            <h2 class="sallingSettingsTitle">${escapeHtml(lang.selectLanguage)}</h2>
            <div class="langList">${optionsHtml}</div>
            <div class="settingActions">
                <button type="button" class="settingsSecondaryBtn" onclick="closeLanguageMenu()">${escapeHtml(lang.close)}</button>
            </div>
        </div>
    `;
    langMenu.style.display = "flex";
}

function closeLanguageMenu() {
    const langMenu = document.getElementById("langMenu");
    if (langMenu) langMenu.style.display = "";
}

function switchLanguage(langCode) {
    safeSetStorage(STORAGE_KEY_PREFERRED_LANGUAGE, langCode);
    const params = new URL(window.location.href).searchParams.toString();
    window.location.href = `../${langCode}/index.html${params ? `?${params}` : ""}`;
}

function onErrorImage(productId) {
    const img = document.getElementById(productId)?.querySelector(".prodImageImage");
    if (img) {
        img.onerror = null;
        img.src = assets.placeholderProduct;
    }
    if (products[productId]) products[productId].i = null;
}

function unitToSI(unit) {
    switch (unit) {
        case "g":
        case "dag":
        case "hg":
            return "kg";
        case "ml":
        case "cl":
        case "dl":
            return "l";
        default:
            return unit;
    }
}

async function genericGet(url, headers, brandId, errorMessage) {
    try {
        const response = await fetch(url, { method: "GET", headers });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (e) {
        console.log(e);
        if (brandId != null && errorMessage != null) addError(brandId, errorMessage);
        return null;
    }
}

function applyProductFilter(brandId) {
    const input = document.getElementById(`${brandId}-filter`);
    globalProductFilter = input?.value?.split(",").map(item => item.trim()).filter(Boolean) ?? [];

    for (const element of document.getElementsByClassName("globalProductFilter")) {
        element.value = globalProductFilter.join(", ");
    }
    for (const brand of supportedBrands.values()) {
        renderBrandList(brand);
    }
}

function emptyCallbackQueue() {
    for (const callback of postRenderCallbacks) {
        callback();
    }
    postRenderCallbacks = [];
}

/* ---------- Offline indicator & protocol-guarded PWA support ---------- */

function isIOSDevice() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function updateOnlineBanner() {
    let banner = document.getElementById("offlineBanner");
    if (!banner) {
        banner = document.createElement("div");
        banner.id = "offlineBanner";
        banner.setAttribute("role", "status");
        const pseudoBody = document.getElementById("pseudoBody");
        pseudoBody?.insertBefore(banner, pseudoBody.firstChild);
    }
    const offline = !navigator.onLine;
    banner.hidden = !offline;
    banner.textContent = offline ? (lang.offlineBanner ?? "Offline — showing cached deals.") : "";
}

function refreshInstallButtons() {
    const shouldShow = isHttpOrigin && !isStandalonePwa && (deferredInstallPrompt != null || isIOSDevice());
    for (const brand of supportedBrands.values()) {
        const container = document.getElementById(brand.id())?.querySelector(".titleButtons");
        if (!container) continue;
        const existing = container.querySelector(".pwaInstallTrigger");
        if (shouldShow && !existing) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "titleActionBtn pwaInstallTrigger";
            btn.title = lang.installApp ?? "Install app";
            btn.textContent = lang.installShort ?? "Install";
            btn.onclick = triggerPwaInstall;
            container.insertBefore(btn, container.firstChild);
        } else if (!shouldShow && existing) {
            existing.remove();
        }
    }
}

async function triggerPwaInstall() {
    if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === "accepted") {
            isStandalonePwa = true;
            deferredInstallPrompt = null;
            refreshInstallButtons();
        }
        return;
    }
    if (isIOSDevice()) {
        const langMenu = document.getElementById("langMenu");
        langMenu.innerHTML = `
            <div class="fullScreenContainer" onclick="event.stopPropagation();">
                <h2 class="sallingSettingsTitle">${escapeHtml(lang.installApp ?? "Install App")}</h2>
                <p class="modalBodyText">${escapeHtml(lang.installIosHint ?? "Tap Share in Safari, then choose Add to Home Screen.")}</p>
                <div class="settingActions">
                    <button type="button" class="settingsApplyBtn" onclick="closeLanguageMenu()">${escapeHtml(lang.close)}</button>
                </div>
            </div>
        `;
        langMenu.style.display = "flex";
    }
}

function initPwa() {
    updateOnlineBanner();
    window.addEventListener("online", updateOnlineBanner);
    window.addEventListener("offline", updateOnlineBanner);

    if (!isHttpOrigin) return; // Keep standalone file:// usage silent and error-free

    isStandalonePwa =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true;

    window.addEventListener("beforeinstallprompt", event => {
        event.preventDefault();
        deferredInstallPrompt = event;
        refreshInstallButtons();
    });

    window.addEventListener("appinstalled", () => {
        isStandalonePwa = true;
        deferredInstallPrompt = null;
        refreshInstallButtons();
    });

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("../sw.js", { scope: "../" }).catch(err => {
            console.warn("Service worker registration skipped:", err);
        });
    }
}

async function main() {
    const frame = document.getElementById("frame");
    const brandSelector = document.getElementById("brandSelector");
    brandSelector.setAttribute("role", "tablist");
    frame.innerHTML = "";
    brandSelector.innerHTML = "";

    for (const brand of supportedBrands.values()) {
        brand.load();
        const brandId = brand.id();
        const [r, g, b] = brand.accentColor;
        frame.innerHTML += `
            <div id="${brandId}" class="brand" role="tabpanel" style="--brand-accent: rgb(${r}, ${g}, ${b});">
                ${loadingBrandHtml(brand)}
            </div>
        `;
        brandSelector.innerHTML += `<button type="button" role="tab" aria-selected="false" class="brandButton" id="${brandId}-button" onclick="selectBrand('${brandId}')">${escapeHtml(brand.shorthand)}</button>`;
    }

    updateBrandSelectorLayout();
    if (typeof ResizeObserver === "function") {
        new ResizeObserver(updateBrandSelectorLayout).observe(brandSelector);
    } else {
        window.addEventListener("resize", updateBrandSelectorLayout);
    }

    initPwa();
    products = safeGetJsonStorage(STORAGE_KEY_PRODUCTS, {}) ?? {};
    productIdsByBrandAndCategory = safeGetJsonStorage(STORAGE_KEY_PRODUCT_IDS, {}) ?? {};
    if (safeGetStorage(STORAGE_KEY_CATEGORY_SCHEMA_VERSION) !== CATEGORY_SCHEMA_VERSION) {
        if (Object.keys(products).length > 0) reclassifyAllProducts();
        safeSetStorage(STORAGE_KEY_CATEGORY_SCHEMA_VERSION, CATEGORY_SCHEMA_VERSION);
    }

    const initialBrand = safeGetStorage(STORAGE_KEY_SELECTED_BRAND) ?? supportedBrands.keys().next().value;
    selectBrand(initialBrand);
    emptyCallbackQueue();

    const loadPromises = [];
    for (const brand of supportedBrands.values()) {
        const panel = document.getElementById(brand.id());
        if (panel?.dataset.loading === "true") continue;
        loadPromises.push(loadBrand(brand));
    }
    await Promise.all(loadPromises);
    refreshInstallButtons();
}

window.addEventListener("load", main);

function hasOpenOverlay() {
    return ["brandSettings", "brandHelp", "langMenu", "keywordModal", "zoom"].some(id => {
        const el = document.getElementById(id);
        return el && el.style.display && el.style.display !== "none";
    });
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeZoomImage();
        closeHelp();
        closeLanguageMenu();
        closeKeywordModal();
        const settings = document.getElementById("brandSettings");
        if (settings) settings.style.display = "";
        return;
    }
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || hasOpenOverlay()) return;
    if (event.key === "ArrowLeft") selectPreviousBrand();
    else if (event.key === "ArrowRight") selectNextBrand();
});

let touchstartX = 0;
let touchstartY = 0;
let isMultiTouch = false;
document.getElementById("frame").addEventListener("touchstart", e => {
    if (e.changedTouches.length > 1) {
        isMultiTouch = true;
        return;
    }
    isMultiTouch = false;
    touchstartX = e.changedTouches[0].screenX;
    touchstartY = e.changedTouches[0].screenY;
}, { passive: true });

document.getElementById("frame").addEventListener("touchend", e => {
    if (isMultiTouch || e.changedTouches.length > 1 || hasOpenOverlay()) return;
    const deltaX = touchstartX - e.changedTouches[0].screenX;
    const deltaY = touchstartY - e.changedTouches[0].screenY;
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > Math.min(screen.availWidth, screen.availHeight) / 3) {
        if (deltaX > 0) selectNextBrand();
        else selectPreviousBrand();
    }
}, { passive: true });