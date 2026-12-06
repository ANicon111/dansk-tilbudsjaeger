/**
 * 
 * @param {string} url 
 * @param {string | null} errorMessage 
 * @param {string | null} brandId 
 * @returns {* | null}
 */
function sallingGet(url, brandId, errorMessage) {
    return genericGet(
        url,
        {
            "Accept-Encoding": "text/json",
        },
        brandId,
        errorMessage
    );
}

/**
 * @param {string} url 
 * @param {string} tenantAlias 
 * @param {string | null} errorMessage 
 * @param {string | null} brandId 
 * @returns {* | null}
 */
function sallingTenantGet(url, tenantAlias, brandId, errorMessage) {
    return genericGet(
        url,
        {
            "Accept-Encoding": "text/json",
            "X-tenantAlias": tenantAlias,
        },
        brandId,
        errorMessage
    );
}

/**
 * Parses a Salling date string: "09.37, 25. april 2026"
 * @param {string} dateString 
 * @returns {Date|null}
 */
function parseSallingDate(dateString) {
    // 1. Define Danish month mapping (lowercase for safety)
    const months = {
        'januar': 0, 'februar': 1, 'marts': 2, 'april': 3, 'maj': 4, 'juni': 5,
        'juli': 6, 'august': 7, 'september': 8, 'oktober': 9, 'november': 10, 'december': 11
    };

    try {
        // 2. Clean and split the string using Regex
        // Matches digits and words, ignoring the comma and periods
        const parts = dateString.toLowerCase().match(/(\d+)\.(\d+),\s+(\d+)\.\s+(\w+)\s+(\d+)/);

        if (!parts) return null;

        // parts[1] = hours, [2] = minutes, [3] = day, [4] = monthName, [5] = year
        const hours = parseInt(parts[1], 10);
        const minutes = parseInt(parts[2], 10);
        const day = parseInt(parts[3], 10);
        const monthIndex = months[parts[4]];
        const year = parseInt(parts[5], 10);

        // 3. Construct the Date object
        // Note: monthIndex is 0-based in JS
        return new Date(year, monthIndex, day, hours, minutes);

    } catch (e) {
        console.log("Invalid date format", e);
        return null;
    }
}

class Salling extends Brand {
    /**
     * 
     * @param {string} name 
     * @param {string} tenantAlias 
     * @param {string} accentColor 
     * @param {string[]} leafletBlacklist 
     */
    constructor(name, tenantAlias, accentColor, leafletBlacklist) {
        super();
        this.name = name;
        this.shorthand = name;
        this.tenantAlias = tenantAlias;
        this.accentColor = accentColor;
        this.settings.leafletBlacklist = leafletBlacklist;
        this.settingConfigs.leafletBlacklist = new SettingConfig(
            (settings) => {
                return `
                    <div class="settingRow">
                        <label>${lang.settings.leafletBlacklist.name}</label>
                        <input class="setting-leafletBlacklist" type="text" value="${(settings.leafletBlacklist || []).join(', ')}" placeholder="${lang.settings.leafletBlacklist.placeholder}">
                    </div>
                `;
            },
            (settings) => {
                settings.leafletBlacklist = document.getElementsByClassName("setting-leafletBlacklist")[0].value?.split(',').map(item => item.trim()).filter(item => item.length > 0) ?? [];
                return true;
            }
        );
        this.settings.enabledStoreList = [];
        this.settingConfigs.enabledStoreList = new SettingConfig(
            (settings) => {
                return `
                    <div class="settingRow">
                        <label>${lang.settings.enabledStoreList.name}</label>
                        <input class="setting-enabledStoreList" type="text" value="${(settings.enabledStoreList || []).join(', ')}" placeholder="${lang.settings.enabledStoreList.placeholder}">
                    </div>
                `;
            },
            (settings) => {
                const newList = document.getElementsByClassName("setting-enabledStoreList")[0].value?.split(',').map(item => item.trim()).filter(item => item.length > 0) ?? [];
                if (JSON.stringify(settings.enabledStoreList) !== JSON.stringify(newList)) {
                    this.forceNextReload = true;
                }
                settings.enabledStoreList = newList;
                return true;
            }
        );
        this.settings.maxStoresPerEnabled = 3;
        this.settingConfigs.maxStoresPerEnabled = new SettingConfig(
            (settings) => {
                return `
                    <div class="settingRow">
                        <label>${lang.settings.maxStoresPerEnabled.name}</label>
                        <input class="setting-maxStoresPerEnabled" type="number" min="1" value="${settings.maxStoresPerEnabled}">
                    </div>
                `;
            },
            (settings) => {
                const val = parseInt(document.getElementsByClassName("setting-maxStoresPerEnabled")[0].value, 10);
                if (!isNaN(val) && val > 0) {
                    if (val != settings.maxStoresPerEnabled) this.forceNextReload = true;
                    settings.maxStoresPerEnabled = val;
                } else {
                    return false;
                }
                return true;
            }
        );
        this.settings.dataSaver = false;
        this.settingConfigs.dataSaver = new SettingConfig(
            (settings) => {
                return `
                    <div class="settingRow checkboxRow">
                        <label class="settingLabelCheckbox">
                            <input class="setting-dataSaver" type="checkbox" ${settings.dataSaver ? 'checked' : ''}>
                            <span>${lang.settings.dataSaver.name}</span>
                        </label>
                    </div>
                `;
            },
            (settings) => {
                settings.dataSaver = document.getElementsByClassName("setting-dataSaver")[0].checked ?? false;
                return true;
            }
        );

        this.settings.updatePeriodMinutes = 30; //This should account for local prices that may change often
        this.stored.stores = [];
        this.stored.storesLastUpdate = null;
    }

    async fetch() {
        const [leafletOk, localOk] = await Promise.all([
            this.fetchLeaflet(),
            this.fetchLocal(),
        ]);
        return leafletOk && localOk;
    }

    async fetchLeaflet() {
        try {
            const leafletsOrder = await sallingTenantGet('https://p-club.dsgapps.dk/api/cp/leafletsOrder', this.tenantAlias, this.id(), lang.errors.failedLeaflet(this.name));
            if (leafletsOrder?.leafletIds == null) return false;
            const leafletPromises = leafletsOrder.leafletIds.map(leaflet => ({
                info: sallingGet(`https://squid-api.tjek.com/v2/catalogs/${leaflet}`, this.id(), lang.errors.failedLeaflet(this.name)),
                pages: sallingGet(`https://squid-api.tjek.com/v2/catalogs/${leaflet}/pages`, this.id(), lang.errors.failedLeaflet(this.name)),
                promotions: sallingGet(`https://squid-api.tjek.com/v2/catalogs/${leaflet}/hotspots`, this.id(), lang.errors.failedLeaflet(this.name)),
            }));
            let ok = true;
            for (const leafletPromise of leafletPromises) {
                const leafletInfo = await leafletPromise.info;
                if (leafletInfo == null) { ok = false; continue; }

                if (this.settings.leafletBlacklist.some(e => leafletInfo.label?.includes(e))) continue;

                const leafletPages = await leafletPromise.pages;
                const promotions = await leafletPromise.promotions;
                if (leafletPages == null || promotions == null) { ok = false; continue; }

                for (const promotion of promotions) {
                    const points = Object.values(promotion.locations)[0];
                    const width = leafletInfo.dimensions?.width ?? 1;
                    const height = leafletInfo.dimensions?.height ?? Math.SQRT2;
                    const top = points[0][1];
                    const right = width - points[2][0];
                    const bottom = height - points[2][1];
                    const left = points[0][0];

                    const runFrom = new Date(promotion.offer.run_from);
                    const runTill = new Date(promotion.offer.run_till);
                    runFrom.setHours(runFrom.getHours() + 12);
                    runTill.setHours(runTill.getHours() - 12);

                    const page = leafletPages[Object.keys(promotion.locations)[0] - 1];
                    let prod = new Product();
                    prod.n = promotion.offer.heading;
                    prod.b = this.id();
                    prod.c = extractTjekCategory(promotion.offer, leafletInfo);

                    prod.i = this.settings.dataSaver ? page?.thumb : page?.view;
                    prod.ic = [width, height, top, right, bottom, left];
                    prod.zi = page?.view;

                    prod.sd = runFrom.toISOString();
                    prod.ed = runTill.toISOString();

                    prod.p = promotion.offer.pricing.price.toFixed(2);
                    prod.op = promotion.offer.pricing.pre_price?.toFixed(2);

                    prod.ls = promotion.offer.quantity.size.from * promotion.offer.quantity.pieces.from;
                    if (promotion.offer.quantity.size.to != promotion.offer.quantity.size.from)
                        prod.us = promotion.offer.quantity.size.to * promotion.offer.quantity.pieces.to;
                    prod.u = promotion.offer.quantity.unit.symbol;

                    addProduct(productSetValue(productSetCategory(productSetUnit(prod))));
                }
            }
            return ok;
        } catch (e) {
            console.log(e);
            addError(this.id(), lang.errors.failedLeaflet(this.name));
            return false;
        }
    }

    async fetchLocal() {
        if (!this.settings.enabledStoreList?.length) return true;

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (this.stored.storesLastUpdate == null || this.stored.storesLastUpdate < yesterday.toISOString()) {
            const fetchedStores = await sallingTenantGet("https://p-club.dsgapps.dk/api/cp/stores", this.tenantAlias, this.id(), lang.errors.failedStoreList(this.name));
            if (fetchedStores == null) return false;
            this.stored.stores = fetchedStores;
            this.stored.storesLastUpdate = (new Date()).toISOString();
            this.store();
        }

        const filteredStores = [];
        for (const enabledStore of this.settings.enabledStoreList) {
            const keyword = enabledStore.toLowerCase();
            let count = 0;

            for (const store of this.stored.stores ?? []) {
                if (count >= this.settings.maxStoresPerEnabled) break;
                if (JSON.stringify(store).toLowerCase().includes(keyword) && !filteredStores.includes(store)) {
                    filteredStores.push(store);
                    count++;
                }
            }
        }

        const storeEntries = filteredStores.map(store => ({
            store,
            promise: sallingTenantGet(`https://p-club.dsgapps.dk/api/cp/lpr/clearanceItems?id=${store.id}`, this.tenantAlias, this.id(), lang.errors.failedLocal(store.name, store.address.city)),
        }));

        let ok = true;
        for (const { store, promise } of storeEntries) {
            try {
                const storeData = await promise;
                if (storeData == null) { ok = false; continue; }

                for (const promotion of storeData.clearanceItems ?? []) {
                    const prod = new Product();
                    prod.n = promotion.titleTxt;
                    prod.b = this.id();
                    prod.sn = storeData.storeNameTxt;
                    prod.c = promotion.categories?.da ?? null;
                    prod.i = promotion.imageUrl;
                    prod.sd = (parseSallingDate(promotion.lastUpdateTxt?.split(':')[1]?.trim() ?? "") ?? new Date()).toISOString();
                    prod.p = promotion.discountedPrice.toFixed(2);
                    prod.op = promotion.regularPrice.toFixed(2);
                    prod.st = promotion.availabilityRangeTxt.split('-')[0].trim().replace('Over ', '').split(' ')[0];

                    addProduct(productSetValue(productSetCategory(productSetUnit(prod))));
                }
            } catch (e) {
                console.log(e);
                addError(this.id(), lang.errors.failedLocal(store.name, store.address.city));
                ok = false;
            }
        }
        return ok;
    }

    loyaltyHtml() {
        if (this.settings.loyaltyCode != null) {
            postRenderCallbacks.push(() => {
                const svg = document.getElementById(`${this.id()}-svg`);
                if (!svg) return;
                try {
                    JsBarcode(svg, this.settings.loyaltyCode, {
                        format: "ean13",
                        flat: true,
                        fontSize: 0
                    });
                } catch (error) {
                    svg.style.display = "none";
                    addWarning(this.id(), lang.invalidLoyaltyCode);
                }
            });
            return `<svg id="${this.id()}-svg" class="sallingBarcode"></svg>`;
        }
    }
}

addBrand(new Salling("Netto", "TID-2Y7JRG", [255, 212, 69], ["Nonfood"]));
addBrand(new Salling("Bilka", "TID-BZ929S", [162, 215, 246], ["Have", "Trend", "Outdoor", "Prosonic"]));
addBrand(new Salling("Føtex", "TID-F86K6Y", [0, 0, 55], ["Inspiration", "føtex ud af huset"]));