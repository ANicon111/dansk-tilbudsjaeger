class Coop extends Brand {
    /**
     * 
     * @param {string} name 
     * @param {string} shorthand 
     * @param {string} apiName 
     * @param {string} accentColor 
     * @param {string[]} leafletBlacklist 
     */
    constructor(name, shorthand, apiName, accentColor, leafletBlacklist) {
        super();
        this.name = name;
        this.shorthand = shorthand;
        this.apiName = apiName;
        this.accentColor = accentColor;
        this.settingConfigs.loyaltyCode = new SettingConfig(
            this.settingConfigs.loyaltyCode.html,
            (_settings) => {
                const raw = document.getElementsByClassName("setting-loyaltyCode")[0].value.trim();
                const code = raw.length > 0 ? raw : null;
                if (code !== this.settings.loyaltyCode) {
                    for (const brand of supportedBrands.values()) {
                        if (!(brand instanceof Coop)) continue;
                        brand.settings.loyaltyCode = code;
                        brand.store();
                        if (brand !== this) {
                            const panel = document.getElementById(brand.id());
                            if (panel) {
                                panel.innerHTML = loadingBrandHtml(brand);
                                renderBrandList(brand);
                            }
                        }
                    }
                    emptyCallbackQueue();
                }
                return true;
            }
        );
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

        this.stored.stores = [];
        this.stored.storesLastUpdate = null;
    }

    async fetch() {
        try {
            const rawData = await genericGet('https://raw.githubusercontent.com/ANicon111/dansk-tilbudsjaeger/data/coop.json', {}, this.id(), lang.errors.failedLeaflet(this.name));
            if (rawData == null) return false;
            const chainsOrder = rawData.chains ?? [];
            const leafletsOrder = rawData.catalogs ?? [];
            const matchingChain = chainsOrder.find(chain => chain.name.toLowerCase().includes(this.apiName));
            const targetChainId = matchingChain ? matchingChain.id : null;

            const filteredLeaflets = targetChainId
                ? leafletsOrder
                    .filter(leaflet => leaflet.chainId === targetChainId)
                    .map(leaflet => leaflet.id)
                : [];

            const leafletPromises = filteredLeaflets.map(leaflet => ({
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

                    prod.ls = promotion.offer.quantity.size.from;
                    if (promotion.offer.quantity.size.to != promotion.offer.quantity.size.from)
                        prod.us = promotion.offer.quantity.size.to;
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
                    console.log(error);
                    svg.style.display = "none";
                    addWarning(this.id(), lang.invalidLoyaltyCode);
                }
            });
            return `<svg id="${this.id()}-svg" class="coopBarcode"></svg>`;
        }
    }
}

addBrand(new Coop("Brugsen", "Brug", "brugsen", [195, 20, 20], []));
addBrand(new Coop("SuperBrugsen &&nbspKvickly", "SB&K", "superbrugsen", [195, 20, 20], []));
addBrand(new Coop("365 discount", "365", "discount", [0, 170, 70], []));
