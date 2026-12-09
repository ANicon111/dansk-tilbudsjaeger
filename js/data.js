// spell-checker:disable
const STORAGE_KEY_PRODUCTS = "products";
const STORAGE_KEY_PRODUCT_IDS = "productIds";
const STORAGE_KEY_SELECTED_BRAND = "selected-brand";
const STORAGE_KEY_PREFERRED_LANGUAGE = "preferred-language";
const STORAGE_KEY_EXPANDED_CATEGORIES = "expanded-categories";
const STORAGE_KEY_USER_KEYWORDS = "user-keywords";
const STORAGE_KEY_CATEGORY_SCHEMA_VERSION = "category-schema-version";
const STORAGE_KEY_BRAND_LAST_UPDATE = (brandId) => brandId;
const STORAGE_KEY_BRAND_SETTINGS = (brandId) => `settings-${brandId}`;
const STORAGE_KEY_BRAND_STORED = (brandId) => `stored-${brandId}`;

function safeGetStorage(key, fallback = null) {
    try {
        const value = localStorage.getItem(key);
        return value == null ? fallback : value;
    } catch {
        return fallback;
    }
}

function safeSetStorage(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch (e) {
        console.warn(`Unable to write localStorage key "${key}":`, e);
        return false;
    }
}

function safeRemoveStorage(key) {
    try {
        localStorage.removeItem(key);
    } catch (e) {
        console.warn(`Unable to remove localStorage key "${key}":`, e);
    }
}

function safeGetJsonStorage(key, fallback = null) {
    try {
        const raw = localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
    } catch {
        return fallback;
    }
}

class Store {
    id = "";
}

class SettingConfig {
    constructor(html = null, parseAndStore = null) {
        if (typeof html === 'function') this.html = html;
        if (typeof parseAndStore === 'function') this.parseAndStore = parseAndStore;
    }
    /**
     * @param {*} settings 
     * @returns {string}
     * @abstract
     */
    html(_settings) {
        return null;
    }

    /**
     * @param {*} settings 
     * @returns {bool} true if succeded
     * @abstract
     */
    parseAndStore(_settings) {
        return false;
    }
}

/**
 * 
 * @param {string} name 
 * @returns {SettingConfig}
 */
function defaultSettingConfig(name) {
    return {
        name: name,
        html(settings) {
            const label = lang.settings?.[this.name]?.name ?? this.name;
            const placeholder = lang.settings?.[this.name]?.placeholder ?? lang.enterSetting(label);
            return `
            <div class="settingRow">
                <label>${label}</label>
                <input class="setting-${this.name}" type="text" value="${JSON.stringify(settings[this.name]).replaceAll("\"", "&quot;")}" placeholder="${placeholder}">
            </div>
        `;
        },
        parseAndStore(settings) {
            try {
                settings[this.name] = JSON.parse(document.getElementsByClassName(`setting-${this.name}`)[0].value)
            } catch (e) {
                console.log(e);
                return false;
            }
            return true;
        },
    };
}

class Brand {
    name = "";
    /** Must be at most 5 characters long */
    shorthand = "";
    accentColor = [0, 0, 0];


    //these are stored in localStorage
    settings = {
        enabled: true,
        groupProducts: true,
        loyaltyCode: null,
        updatePeriodMinutes: 120, //Should be a sane default for leaflet-only stores
        ignoreThreshold: 200,
    };
    stored = {};

    /** @type {Object<string,SettingConfig>} */
    settingConfigs = {
        enabled: new SettingConfig(
            (settings) => {
                return `
                    <div class="settingRow checkboxRow">
                        <label class="settingLabelCheckbox">
                            <input class="setting-enabled" type="checkbox" ${settings.enabled ? 'checked' : ''}>
                            <span>${lang.settings.enabled.name}</span>
                        </label>
                    </div>
                `;
            },
            (settings) => {
                settings.enabled = document.getElementsByClassName("setting-enabled")[0].checked;
                return true;
            }
        ),
        groupProducts: new SettingConfig(
            (settings) => {
                return `
                    <div class="settingRow checkboxRow">
                        <label class="settingLabelCheckbox">
                            <input class="setting-groupProducts" type="checkbox" ${settings.groupProducts ? 'checked' : ''}>
                            <span>${lang.settings?.groupProducts?.name ?? "Group products"}</span>
                        </label>
                    </div>
                `;
            },
            (settings) => {
                settings.groupProducts = document.getElementsByClassName("setting-groupProducts")[0].checked;
                return true;
            }
        ),
        loyaltyCode: new SettingConfig(
            (settings) => {
                return `
                    <div class="settingRow">
                        <label>${lang.settings.loyaltyCode.name}</label>
                        <input class="setting-loyaltyCode" type="text" value="${settings.loyaltyCode ?? ''}" placeholder="${lang.settings.loyaltyCode.placeholder}">
                    </div>
                `;
            },
            (settings) => {
                const code = document.getElementsByClassName("setting-loyaltyCode")[0].value.trim();
                settings.loyaltyCode = code.length > 0 ? code : null;
                return true;
            }
        ),
        updatePeriodMinutes: new SettingConfig(
            (settings) => {
                return `
                    <div class="settingRow">
                        <label>${lang.settings.updatePeriodMinutes.name}</label>
                        <input class="setting-updatePeriodMinutes" type="number" min="1" value="${settings.updatePeriodMinutes}">
                    </div>
                `;
            },
            (settings) => {
                const val = parseInt(document.getElementsByClassName("setting-updatePeriodMinutes")[0].value, 10);
                if (!isNaN(val) && val > 0) {
                    settings.updatePeriodMinutes = val;
                } else {
                    return false;
                }
                return true;
            }
        ),
        ignoreThreshold: new SettingConfig(
            (settings) => {
                return `
                    <div class="settingRow">
                        <label>${lang.settings.ignoreThreshold.name}</label>
                        <input class="setting-ignoreThreshold" type="number" min="0" value="${settings.ignoreThreshold}">
                    </div>
                `;
            },
            (settings) => {
                const val = parseInt(document.getElementsByClassName("setting-ignoreThreshold")[0].value, 10);
                if (!isNaN(val) && val >= 0) {
                    settings.ignoreThreshold = val;
                } else {
                    return false;
                }
                return true;
            }
        ),
    }

    /**
     * @param {Brand} brand 
     * @returns {string}
    */
    id() {
        return encodeURIComponent(`brand-${this.name}`).replaceAll("'", "%27");
    }


    forceNextReload = false;
    /**
     * @abstract
     */
    async fetch() {
        throw new Error(`Fetch isn't implemented for ${this.name}`);
    }

    /**
     * @abstract
     * @returns {string | undefined} returns null if there is no loyalty program
     */
    loyaltyHtml() {
        return null;
    }

    helpHtml() {
        let html = `
            <div class="fullScreenContainer">
                <h2 class="sallingSettingsTitle">${lang.helpTitle(this.name)}</h2>
                <p style="text-align: center; margin-bottom: 1.5rem; font-size: 1rem;">
                    ${lang.helpStoreInstructions[this.id()] ?? lang.helpStoreInstructions[this.shorthand] ?? lang.helpStoreInstructions[this.name] ?? lang.helpStoreInstructions.default}
                </p>
                <h3 class="sallingSettingsTitle" style="font-size: 1.15rem; border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 0.5rem;">${lang.settingsHelpTitle}</h3>
                <div style="display: flex; flex-direction: column; gap: 1rem; text-align: left;">
        `;
        for (const property in this.settings) {
            const settingInfo = lang.settings?.[property];
            const helpText = settingInfo?.description ?? lang.helpSettingsPlaceholder(property);
            const settingName = settingInfo?.name ?? property;
            html += `
                <div>
                    <strong style="font-size: 0.95rem;">${settingName}</strong>
                    <p style="margin: 0.25rem 0 0 0; font-size: 0.85rem; line-height: 1.4;">${helpText}</p>
                </div>
            `;
        }
        html += `
                </div>
            </div>
        `;
        return html;
    }

    store() {
        safeSetStorage(STORAGE_KEY_BRAND_SETTINGS(this.id()), JSON.stringify(this.settings));
        safeSetStorage(STORAGE_KEY_BRAND_STORED(this.id()), JSON.stringify(this.stored));
    }
    load() {
        try {
            const storedSettings = safeGetStorage(STORAGE_KEY_BRAND_SETTINGS(this.id()));
            const storedValues = safeGetStorage(STORAGE_KEY_BRAND_STORED(this.id()));
            if (storedSettings != null) Object.entries(JSON.parse(storedSettings)).forEach((keyVal) => { if (Object.hasOwn(this.settings, keyVal[0])) this.settings[keyVal[0]] = keyVal[1]; });
            if (storedValues != null) Object.entries(JSON.parse(storedValues)).forEach((keyVal) => { if (Object.hasOwn(this.stored, keyVal[0])) this.stored[keyVal[0]] = keyVal[1]; });
        } catch {
            localStorage.clear();
            location.reload();
        }
    }

    setSettings() {
        let success = true;
        for (const property in this.settings) {
            document.getElementsByClassName(`setting-${property}`)[0].style.backgroundColor = null;
            if (!(this.settingConfigs[property]?.parseAndStore(this.settings) ?? defaultSettingConfig(property).parseAndStore(this.settings))) {
                document.getElementsByClassName(`setting-${property}`)[0].style.backgroundColor = "rgb(160,40,40)";
                success = false;
            }
        }
        if (success) this.store();
        return success;
    }

    settingsHtml() {
        let html = `
            <div class="fullScreenContainer" onclick="event.stopPropagation();">
                <h2 class="sallingSettingsTitle">${lang.settingsTitle(this.name)}</h2>
        `;
        for (const property in this.settings) {
            html += this.settingConfigs[property]?.html(this.settings) ?? defaultSettingConfig(property).html(this.settings);
        }
        html += `
                <div class="settingActions">
                    <button class="settingsApplyBtn" onclick="applyAndCloseSettings('${this.id()}');">${lang.applySettings}</button>
                </div>
            </div>
        `;
        return html;
    }
}
/**
 * @type {Map<string, Brand>}
 */
const supportedBrands = new Map();

/**
 * @param {Brand} brand 
 */
function addBrand(brand) {
    supportedBrands.set(brand.id(), brand);
}

/**
 * @param {string} id 
 */
function getBrandById(id) {
    return supportedBrands.get(id);
}

// cross-store standardized product
// I'm not sure if this does anything to the serialized object, but I kept the functions out just in categories
class Product {
    /**@type {string} name*/
    n = null;
    /**@type {string} brand*/
    b = null;
    /**@type {string | null} store name, null for leaflet items*/
    sn = null;
    /**@type {string | null} category, null means miscellaneous or non-food*/
    c = null;
    /**@type {string | null} raw store category before normalization*/
    rc = null;

    /**@type {string | null} image link, null means placeholder will be used*/
    i = null;
    /**@type {number[] | null} image crop, stored as a floating value array: [width, height, top, right, bottom, left], null for no crop */
    ic = null;
    /**@type {string | null} zoom image link, null means same as image link*/
    zi = null;

    /**@type {string} start date, as ISO string*/
    sd = null;
    /**@type {string | null} end date, as ISO string, null for unknown or as long as it's available*/
    ed = null;

    /**@type {number} current price*/
    p = null;
    /**@type {number | null} old price, null means unknown*/
    op = null;
    /**@type {number | null} stock, null means unknown*/
    st = null;
    /**@type {number | null} lower size, null means not given*/
    ls = null;
    /**@type {number} upper size, negative means guessed*/
    us = null;

    /**@type {string} unit*/
    u = null;
    /**@type {number} upper price per unit, SI adjusted*/
    upu = null;
    /**@type {number} lower price per unit, SI adjusted*/
    lpu = null;

    /**@type {number} value score, for sorting*/
    v = null;
}
/**
 * @type {{string:{string:string[]}}}
 */
let productIdsByBrandAndCategory = {};

/**
 * @type {{string:Product}}
 */
let products = {};

/**
 * @param {Product} prod 
 */
function productId(prod) {
    return encodeURIComponent(`prod-${prod.b}${prod.sn ?? ""}${prod.n}${prod.p}`).replaceAll("'", "%27");
}

/**
 * @param {Product} prod 
 */
function productSearchString(prod) {
    return `${prod.n}`.toLowerCase();
}

/**
 * 
 * @param {string} brandId 
 * @param {string} category 
 * @returns 
 */
function categoryId(brandId, category) {
    return encodeURIComponent(`cat-${brandId}${category}`).replaceAll("'", "%27");
}

/**
 * @param {Product} prod 
 */
function cloneProduct(prod) {
    const prodClone = new Product();
    for (const entry of Object.entries(prod)) prodClone[entry[0]] = entry[1];
    return prodClone;
}

/**
 * Extracts an optional category hint from a Tjek leaflet offer or catalog object.
 * @param {any} offer
 * @param {any} [leafletInfo]
 * @returns {string | null}
 */
function extractTjekCategory(offer, leafletInfo = null) {
    if (!offer) return null;
    if (typeof offer.category === "string" && offer.category.trim()) return offer.category;
    if (typeof offer.category?.name === "string" && offer.category.name.trim()) return offer.category.name;
    if (Array.isArray(offer.categories) && offer.categories.length > 0) {
        const first = offer.categories[0];
        if (typeof first === "string") return first;
        if (typeof first?.name === "string") return first.name;
    }
    if (typeof leafletInfo?.label === "string" && normalizeRawCategory(leafletInfo.label) != null) {
        return leafletInfo.label;
    }
    return null;
}

const CATEGORY_SCHEMA_VERSION = "2";

const CATEGORY_RULES = [
    ["fruitsandvegetables", ["fruitsandvegetables", "frugt", "grønt", "salat"]],
    ["meat", ["meat", "kød", "fisk", "fjerkræ", "slagt", "delikatesse"]],
    ["dairy", ["dairy", "mejeri", "ost", "mælk", "yoghurt", "smør"]],
    ["eggs", ["eggs", "æg"]],
    ["drinks", ["drinks", "drikke", "vin", "øl", "vand", "sodavand", "spiritus", "juice"]],
    ["bread", ["bread", "brød", "bager", "bavinchi", "bagværk"]],
    ["cupboard", ["cupboard", "kolonial", "tørvare", "konserves", "pasta", "kaffe", "krydder", "bagning", "morgenmad"]],
    ["semiprepared", ["semiprepared", "nemt", "hurtigt", "færdigret", "frost", "frys", "pizza", "madpakke"]],
    ["dessert", ["dessert", "slik", "chokolade", "kage", "flødeis", "ispind", "isbar", "snack", "chips", "konfekture", "søde"]],
];

/**
 * Broad store departments that commonly contain multiple internal categories (e.g. "Mejeri & køl", "Brød & kager").
 * For these, a specific non-produce keyword overrides the department label while fruit flavor words do not.
 */
function isMixedRawCategory(raw) {
    if (!raw || typeof raw !== "string") return false;
    const norm = raw.trim().toLowerCase();
    return norm.includes("køl") || (norm.includes("brød") && norm.includes("kage"));
}

/**
 * Maps a raw Danish or English store category label to an internal category key.
 * @param {string | null | undefined} raw
 * @returns {string | null}
 */
function normalizeRawCategory(raw) {
    if (!raw || typeof raw !== "string") return null;
    const norm = raw.trim().toLowerCase();
    if (!norm) return null;
    if (categories.includes(norm)) return norm;
    if (/\bis\b/.test(norm)) return "dessert";
    for (const [target, needles] of CATEGORY_RULES) {
        if (needles.some(needle => norm.includes(needle))) {
            return target;
        }
    }
    return null;
}

/**
 * @param {Product} prod 
 */
function productSetCategory(prod) {
    if (prod.rc === undefined) prod.rc = prod.c;
    const rawCat = prod.rc ?? prod.c;

    // User-defined keywords always take highest priority so overrides win immediately
    const match = findMatchingKeyword(prod);
    if (match?.isUser) {
        prod.c = match.entry.category;
        return prod;
    }

    const normalizedRaw = normalizeRawCategory(rawCat);

    // Inside broad mixed departments (e.g. "Mejeri & køl", "Brød & kager"), let specific keywords win
    // unless the keyword is a fruit/veg flavor word (e.g. "jordbær", "æble" inside yogurt/kefir)
    if (isMixedRawCategory(rawCat) && match != null && match.entry.category !== "fruitsandvegetables") {
        prod.c = match.entry.category;
        return prod;
    }

    // Store-provided category normalization, falling back to built-in keyword inference
    prod.c = normalizedRaw ?? match?.entry.category ?? "misc";

    return prod;
}

/**
 * @param {Product} prod 
 */
function productSetUnit(prod) {
    switch (prod.u) {
        case "pcs":
        case "Stk.":
        case "stk":
        case "stk.":
            prod.u = "piece";
            break;
        case "ltr":
            prod.u = "l";
            break;
    }

    if (prod.u == null || prod.u == "piece" || prod.ls < 0) {
        const match = findMatchingKeyword(prod);
        if (match != null) {
            const baseCount = prod.ls != null && prod.ls > 0 ? prod.ls : 1;
            prod.u = match.entry.unit;
            prod.ls = -match.entry.sizeGuess * baseCount * (prod.u == "piece" ? -1 : 1);
        } else if (prod.ls < 0) {
            prod.ls = 1;
            prod.u = "piece";
        }
        prod.ls ??= 1;
        prod.u ??= "piece";
    }

    // price per (SI) unit calc
    let pricePerUnitAdjustment = 1;
    switch (prod.u) {
        case "dl":
        case "hg":
            pricePerUnitAdjustment = 10;
            break;
        case "cl":
        case "dag":
            pricePerUnitAdjustment = 100;
            break;
        case "ml":
        case "g":
            pricePerUnitAdjustment = 1000;
            break;
    }
    prod.upu = (prod.p / Math.abs(prod.ls) * pricePerUnitAdjustment).toFixed(2);
    prod.lpu = (prod.p / Math.abs(prod.us ?? prod.ls) * pricePerUnitAdjustment).toFixed(2);

    return prod;
}


/**
 * @param {Product} prod 
 */
function productSetValue(prod) {
    const price = Number(prod.p);
    const lpu = Number(prod.lpu);
    if (!(price > 0) || !(lpu > 0)) {
        prod.v = 0;
        return prod;
    }
    const base = 1 / lpu;                                               // based on the price per unit, giving the best initial value
    const existingModifier = prod.v ?? 1;                               // this allows for modifiers set by fetch scripts
    const discountModifier = Math.sqrt((Number(prod.op) || price) / price); // sqrt because discount %s only roughly indicate value
    const sizeGuessModifier = prod.ls < 0 ? 0.5 : 1;                    // guessed size means less certain knowledge

    const currentTime = new Date().toISOString();                       // if a product is not available, value is very small
    const notAvailableModifier = (prod.sd > currentTime || currentTime > (prod.ed ?? currentTime)) ? 0.0001 : 1;

    let unitModifier = 1;                                               // some units imply worse values, or for piece prices, less knowledge
    switch (prod.u) {
        case "piece":
            unitModifier = 0.5;
            break;
        case "l":
            unitModifier = 0.33;
            break;
        case "dl":
            unitModifier = 0.5;
            break;
        case "cl":
            unitModifier = 0.5;
            break;
        case "ml":
            unitModifier = 0.66;
            break;
    }

    const stock = prod.st ?? 6;
    let stockModifier = 1;                                              // a higher stock gives a higher chance to find it in store
    if (stock >= 10) stockModifier = 1.25;
    if (stock < 5) stockModifier = 0.66;

    // console.log(base, notAvailableModifier, existingModifier, discountModifier, unitModifier, stockModifier, sizeGuessModifier, prod);
    prod.v = base * notAvailableModifier * existingModifier * discountModifier * unitModifier * stockModifier * sizeGuessModifier;
    return prod;
}

/**
 * @param {Product} prod 
 */
function addProduct(prod) {
    const product = cloneProduct(prod);
    let pid = productId(product);
    products[pid] = product;
    if (productIdsByBrandAndCategory[product.b] == null)
        productIdsByBrandAndCategory[product.b] = {};
    if (productIdsByBrandAndCategory[product.b][product.c] == null)
        productIdsByBrandAndCategory[product.b][product.c] = [];
    if (!productIdsByBrandAndCategory[product.b][product.c].includes(pid))
        productIdsByBrandAndCategory[product.b][product.c].push(pid);
}

/**
 * @param {string} pid 
 */
function deleteProduct(pid) {
    const prod = products[pid];
    if (!prod) return;
    delete products[pid];
    const list = productIdsByBrandAndCategory[prod.b]?.[prod.c];
    if (list) {
        const idx = list.indexOf(pid);
        if (idx !== -1) list.splice(idx, 1);
    }
}

function regroupProducts() {
    productIdsByBrandAndCategory = {};
    for (const [pid, prod] of Object.entries(products)) {
        if (productIdsByBrandAndCategory[prod.b] == null)
            productIdsByBrandAndCategory[prod.b] = {};
        if (productIdsByBrandAndCategory[prod.b][prod.c] == null)
            productIdsByBrandAndCategory[prod.b][prod.c] = [];
        if (!productIdsByBrandAndCategory[prod.b][prod.c].includes(pid))
            productIdsByBrandAndCategory[prod.b][prod.c].push(pid);
    }
}

/**
 * Re-runs unit, category, and value inference across all cached products (e.g. after editing custom keywords).
 */
function reclassifyAllProducts() {
    for (const prod of Object.values(products)) {
        prod.v = null;
        productSetUnit(prod);
        productSetCategory(prod);
        productSetValue(prod);
    }
    regroupProducts();
    safeSetStorage(STORAGE_KEY_PRODUCTS, JSON.stringify(products));
    safeSetStorage(STORAGE_KEY_PRODUCT_IDS, JSON.stringify(productIdsByBrandAndCategory));
}

const categories = ["fruitsandvegetables", "meat", "dairy", "eggs", "drinks", "bread", "cupboard", "semiprepared", "dessert", "misc"];

/**
 * @param {Product} prod 
 * @param {string} keyword 
 */
function productContainsKeyword(prod, keyword) {
    const entry = userKeywords[keyword] ?? keywords[keyword];
    if (!entry) return false;
    return textMatchesKeyword(productSearchString(prod), keyword, entry.combined);
}


const assets = {
    placeholderProduct: "../assets/product.webp",
};
