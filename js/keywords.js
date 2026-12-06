// spell-checker:disable
class Keyword {
    constructor(category, sizeGuess, unit, combined = true) {
        this.category = category;
        this.sizeGuess = sizeGuess;
        this.unit = unit;
        this.combined = combined;
    }
}

const keywords = {
    // Brands (single-category only; multi-category store brands like egelykke/løgismose are intentionally omitted)
    "aalborg": new Keyword("drinks", 700, "ml"),
    "actimel": new Keyword("dairy", 100, "ml"),
    "activia": new Keyword("dairy", 500, "g"),
    "akvavit": new Keyword("drinks", 700, "ml"),
    "albani": new Keyword("drinks", 330, "ml"),
    "aqua d'or": new Keyword("drinks", 1, "l"),
    "aquavit": new Keyword("drinks", 700, "ml"),
    "arla": new Keyword("dairy", 500, "ml"),
    "arnbitter": new Keyword("drinks", 700, "ml"),
    "carlsberg": new Keyword("drinks", 330, "ml"),
    "castello": new Keyword("dairy", 150, "g"),
    "ceres": new Keyword("drinks", 330, "ml"),
    "cheasy": new Keyword("dairy", 500, "g"),
    "coca-cola": new Keyword("drinks", 1.5, "l"),
    "danonino": new Keyword("dairy", 200, "g"),
    "fanta": new Keyword("drinks", 1.5, "l", false),
    "faxe kondi": new Keyword("drinks", 1.5, "l"),
    "gammeldansk": new Keyword("drinks", 700, "ml"),
    "harboe": new Keyword("drinks", 1, "l"),
    "haribo": new Keyword("dessert", 200, "g"),
    "kohberg": new Keyword("bread", 500, "g"),
    "maaza": new Keyword("drinks", 330, "ml"),
    "mogu": new Keyword("drinks", 320, "ml", false),
    "mokai": new Keyword("drinks", 330, "ml"),
    "pepsi": new Keyword("drinks", 1.5, "l", false),
    "philadelphia": new Keyword("dairy", 200, "g"),
    "pågen": new Keyword("bread", 500, "g"),
    "riberhus": new Keyword("dairy", 500, "g"),
    "schulstad": new Keyword("bread", 500, "g"),
    "somersby": new Keyword("drinks", 330, "ml"),
    "thisted": new Keyword("drinks", 500, "ml"),
    "tuborg squash": new Keyword("drinks", 1.5, "l"),
    "tuborg": new Keyword("drinks", 330, "ml"),
    "yoggi": new Keyword("dairy", 1, "kg"),

    // Modifiers & compounds overriding base nouns
    "pizzasauce": new Keyword("cupboard", 400, "g"),
    "pastasauce": new Keyword("cupboard", 400, "g"),
    "kirsebærsauce": new Keyword("cupboard", 500, "g"),
    "pålægschokolade": new Keyword("dessert", 200, "g"),
    "pålægssalat": new Keyword("semiprepared", 200, "g"),
    "franske kartofler": new Keyword("dessert", 175, "g"),
    "flødekartofler": new Keyword("semiprepared", 1, "kg"),
    "suppeboller": new Keyword("semiprepared", 300, "g"),
    "salatost": new Keyword("dairy", 200, "g"),
    "toast ost": new Keyword("dairy", 200, "g"),
    "proteindrik": new Keyword("dairy", 500, "ml"),
    "drikkeyoghurt": new Keyword("dairy", 330, "ml"),
    "drikkeyog": new Keyword("dairy", 330, "ml"),
    "drikkeskyr": new Keyword("dairy", 330, "ml"),
    "frugtstænger": new Keyword("cupboard", 100, "g"),
    "brus": new Keyword("drinks", 1, "l", false),
    "postej": new Keyword("meat", 250, "g"),
    "sauce": new Keyword("cupboard", 400, "g"),
    "grønt": new Keyword("fruitsandvegetables", 500, "g"),

    // Fruits & Vegetables
    "agurk": new Keyword("fruitsandvegetables", 300, "g"),
    "appelsiner": new Keyword("fruitsandvegetables", 200, "g"),
    "appelsin": new Keyword("fruitsandvegetables", 200, "g", false),
    "aubergine": new Keyword("fruitsandvegetables", 300, "g"),
    "avocado": new Keyword("fruitsandvegetables", 150, "g"),
    "bananer": new Keyword("fruitsandvegetables", 120, "g"),
    "banan": new Keyword("fruitsandvegetables", 120, "g", false),
    "blomkål": new Keyword("fruitsandvegetables", 800, "g"),
    "blommer": new Keyword("fruitsandvegetables", 50, "g"),
    "blåbær": new Keyword("fruitsandvegetables", 125, "g"),
    "broccoli": new Keyword("fruitsandvegetables", 350, "g"),
    "bær": new Keyword("fruitsandvegetables", 125, "g", false),
    "champignon": new Keyword("fruitsandvegetables", 250, "g"),
    "citroner": new Keyword("fruitsandvegetables", 100, "g"),
    "citron": new Keyword("fruitsandvegetables", 100, "g", false),
    "clementin": new Keyword("fruitsandvegetables", 100, "g"),
    "druer": new Keyword("fruitsandvegetables", 500, "g"),
    "figner": new Keyword("fruitsandvegetables", 100, "g"),
    "forårsløg": new Keyword("fruitsandvegetables", 100, "g"),
    "frugter": new Keyword("fruitsandvegetables", 150, "g"),
    "granatæble": new Keyword("fruitsandvegetables", 250, "g"),
    "græskar": new Keyword("fruitsandvegetables", 1.5, "kg"),
    "grønkål": new Keyword("fruitsandvegetables", 300, "g"),
    "grøntsag": new Keyword("fruitsandvegetables", 400, "g"),
    "gulerød": new Keyword("fruitsandvegetables", 500, "g"),
    "hindbær": new Keyword("fruitsandvegetables", 125, "g"),
    "hvidkål": new Keyword("fruitsandvegetables", 1.2, "kg"),
    "hvidløg": new Keyword("fruitsandvegetables", 50, "g"),
    "icebergsalat": new Keyword("fruitsandvegetables", 300, "g"),
    "ingefær": new Keyword("fruitsandvegetables", 100, "g"),
    "isbjergsalat": new Keyword("fruitsandvegetables", 300, "g"),
    "jordbær": new Keyword("fruitsandvegetables", 250, "g"),
    "kartofler": new Keyword("fruitsandvegetables", 1, "kg"),
    "kiwi": new Keyword("fruitsandvegetables", 75, "g", false),
    "klementin": new Keyword("fruitsandvegetables", 100, "g"),
    "kål": new Keyword("fruitsandvegetables", 500, "g", false),
    "løg": new Keyword("fruitsandvegetables", 500, "g", false),
    "majs": new Keyword("fruitsandvegetables", 200, "g", false),
    "mandarin": new Keyword("fruitsandvegetables", 100, "g"),
    "mango": new Keyword("fruitsandvegetables", 250, "g", false),
    "melon": new Keyword("fruitsandvegetables", 1, "kg", false),
    "peberfrugt": new Keyword("fruitsandvegetables", 150, "g"),
    "porrer": new Keyword("fruitsandvegetables", 150, "g"),
    "pærer": new Keyword("fruitsandvegetables", 150, "g"),
    "pære": new Keyword("fruitsandvegetables", 150, "g", false),
    "radiser": new Keyword("fruitsandvegetables", 150, "g"),
    "rødbeder": new Keyword("fruitsandvegetables", 500, "g"),
    "rødkål": new Keyword("fruitsandvegetables", 1.2, "kg"),
    "rødløg": new Keyword("fruitsandvegetables", 500, "g"),
    "salat": new Keyword("fruitsandvegetables", 200, "g", false),
    "selleri": new Keyword("fruitsandvegetables", 500, "g"),
    "spidskål": new Keyword("fruitsandvegetables", 500, "g"),
    "spinat": new Keyword("fruitsandvegetables", 150, "g"),
    "squash": new Keyword("fruitsandvegetables", 250, "g", false),
    "survarer": new Keyword("fruitsandvegetables", 400, "g"),
    "tomater": new Keyword("fruitsandvegetables", 250, "g"),
    "tomat": new Keyword("fruitsandvegetables", 80, "g", false),
    "vandmelon": new Keyword("fruitsandvegetables", 4, "kg"),
    "æbler": new Keyword("fruitsandvegetables", 150, "g"),
    "æble": new Keyword("fruitsandvegetables", 150, "g", false),

    // Meat & Fish
    "andebryst": new Keyword("meat", 400, "g"),
    "andelår": new Keyword("meat", 500, "g"),
    "bacon": new Keyword("meat", 200, "g"),
    "chorizo": new Keyword("meat", 100, "g"),
    "cocktailpølser": new Keyword("meat", 300, "g"),
    "entrecote": new Keyword("meat", 300, "g"),
    "fiskefilet": new Keyword("meat", 400, "g"),
    "fisk": new Keyword("meat", 400, "g", false),
    "flanksteak": new Keyword("meat", 500, "g"),
    "flæskesteg": new Keyword("meat", 1.2, "kg"),
    "flæskesvær": new Keyword("meat", 100, "g"),
    "flæsk": new Keyword("meat", 300, "g", false),
    "frikadeller": new Keyword("meat", 400, "g"),
    "grillpølser": new Keyword("meat", 400, "g"),
    "grisekød": new Keyword("meat", 500, "g"),
    "gyros": new Keyword("meat", 350, "g"),
    "hakket gris": new Keyword("meat", 500, "g"),
    "hakket oksekød": new Keyword("meat", 500, "g"),
    "hakket svinekød": new Keyword("meat", 500, "g"),
    "hamburgerryg": new Keyword("meat", 900, "g"),
    "hotdogpølser": new Keyword("meat", 350, "g"),
    "kalkunbryst": new Keyword("meat", 400, "g"),
    "kalkun": new Keyword("meat", 400, "g"),
    "kalveculotte": new Keyword("meat", 800, "g"),
    "kebab": new Keyword("meat", 350, "g"),
    "kotelet": new Keyword("meat", 350, "g"),
    "kyllingebryst": new Keyword("meat", 500, "g"),
    "kyllingeinderfilet": new Keyword("meat", 400, "g"),
    "kyllingekød": new Keyword("meat", 500, "g"),
    "kyllingesteak": new Keyword("meat", 400, "g"),
    "kyllingeunderlår": new Keyword("meat", 500, "g"),
    "kylling": new Keyword("meat", 1.1, "kg", false),
    "kødboller": new Keyword("meat", 450, "g"),
    "kød": new Keyword("meat", 400, "g", false),
    "kålpølse": new Keyword("meat", 400, "g"),
    "laksestykke": new Keyword("meat", 250, "g"),
    "laks": new Keyword("meat", 400, "g", false),
    "lammeculotte": new Keyword("meat", 600, "g"),
    "leverpostej": new Keyword("meat", 200, "g"),
    "makrel": new Keyword("meat", 125, "g"),
    "medister": new Keyword("meat", 500, "g"),
    "mørbradbøffer": new Keyword("meat", 300, "g"),
    "mørbrad": new Keyword("meat", 500, "g"),
    "nakkefilet": new Keyword("meat", 1, "kg"),
    "oksemørbrad": new Keyword("meat", 600, "g"),
    "pork": new Keyword("meat", 400, "g", false),
    "pølser": new Keyword("meat", 350, "g"),
    "rejer": new Keyword("meat", 200, "g", false),
    "ribbenssteg": new Keyword("meat", 1.2, "kg"),
    "ribbensteg": new Keyword("meat", 1.2, "kg"),
    "ribeye": new Keyword("meat", 300, "g"),
    "roastbeef": new Keyword("meat", 600, "g"),
    "rødspætte": new Keyword("meat", 400, "g"),
    "salami": new Keyword("meat", 150, "g", false),
    "saltkød": new Keyword("meat", 150, "g"),
    "sild": new Keyword("meat", 400, "g", false),
    "skinke": new Keyword("meat", 150, "g"),
    "spareribs": new Keyword("meat", 500, "g"),
    "spegepølse": new Keyword("meat", 200, "g"),
    "steak": new Keyword("meat", 300, "g", false),
    "stegeflæsk": new Keyword("meat", 500, "g"),
    "svinemørbrad": new Keyword("meat", 500, "g"),
    "sylte": new Keyword("meat", 250, "g"),
    "torsk": new Keyword("meat", 400, "g", false),
    "tunfilet": new Keyword("meat", 150, "g"),
    "tun": new Keyword("meat", 150, "g", false),
    "wienerschnitzel": new Keyword("meat", 400, "g"),
    "wienerpølser": new Keyword("meat", 350, "g"),
    "wings": new Keyword("meat", 500, "g", false),

    // Dairy
    "a38": new Keyword("dairy", 1, "l", false),
    "blåskimmel": new Keyword("dairy", 150, "g"),
    "brie": new Keyword("dairy", 200, "g", false),
    "budding": new Keyword("dairy", 200, "g", false),
    "burrata": new Keyword("dairy", 125, "g"),
    "camembert": new Keyword("dairy", 200, "g"),
    "cheddar": new Keyword("dairy", 200, "g"),
    "cremefine": new Keyword("dairy", 250, "ml"),
    "cremefraiche": new Keyword("dairy", 250, "g"),
    "dessertost": new Keyword("dairy", 150, "g"),
    "feta": new Keyword("dairy", 150, "g", false),
    "flødeost": new Keyword("dairy", 200, "g"),
    "fløde": new Keyword("dairy", 500, "ml", false),
    "gedeost": new Keyword("dairy", 150, "g"),
    "gouda": new Keyword("dairy", 400, "g"),
    "grana padano": new Keyword("dairy", 150, "g"),
    "grillost": new Keyword("dairy", 200, "g"),
    "havarti": new Keyword("dairy", 300, "g"),
    "havredrik": new Keyword("dairy", 1, "l"),
    "hytteost": new Keyword("dairy", 300, "g"),
    "kakaomælk": new Keyword("dairy", 1, "l"),
    "kefir": new Keyword("dairy", 1, "kg"),
    "koldskål": new Keyword("dairy", 1, "l"),
    "kærnemælk": new Keyword("dairy", 1, "l"),
    "letmælk": new Keyword("dairy", 1, "l"),
    "madfløde": new Keyword("dairy", 250, "ml"),
    "margarine": new Keyword("dairy", 500, "g", false),
    "minimælk": new Keyword("dairy", 1, "l"),
    "mozzarella": new Keyword("dairy", 125, "g"),
    "myseost": new Keyword("dairy", 250, "g"),
    "mælk": new Keyword("dairy", 1, "l", false),
    "ostehaps": new Keyword("dairy", 180, "g"),
    "ost": new Keyword("dairy", 300, "g", false),
    "parmesan": new Keyword("dairy", 150, "g"),
    "piskefløde": new Keyword("dairy", 500, "ml"),
    "revet ost": new Keyword("dairy", 150, "g"),
    "skiveost": new Keyword("dairy", 200, "g"),
    "skummetmælk": new Keyword("dairy", 1, "l"),
    "skyr": new Keyword("dairy", 1, "kg"),
    "skæreost": new Keyword("dairy", 500, "g"),
    "smelteost": new Keyword("dairy", 200, "g"),
    "smørbar": new Keyword("dairy", 200, "g"),
    "smør": new Keyword("dairy", 200, "g", false),
    "sødmælk": new Keyword("dairy", 1, "l"),
    "tzatziki": new Keyword("dairy", 200, "g"),
    "yoghurt": new Keyword("dairy", 1, "kg"),

    // Eggs
    "frilandsæg": new Keyword("eggs", 1, "piece"),
    "skrabeæg": new Keyword("eggs", 1, "piece"),
    "buræg": new Keyword("eggs", 1, "piece"),
    "økoæg": new Keyword("eggs", 1, "piece"),
    "æg": new Keyword("eggs", 1, "piece", false),

    // Drinks
    "cider": new Keyword("drinks", 330, "ml"),
    "danskvand": new Keyword("drinks", 1.5, "l"),
    "energidrik": new Keyword("drinks", 500, "ml"),
    "gin": new Keyword("drinks", 700, "ml", false),
    "gløgg": new Keyword("drinks", 750, "ml"),
    "hvidvin": new Keyword("drinks", 750, "ml"),
    "iste": new Keyword("drinks", 1, "l", false),
    "juice": new Keyword("drinks", 1, "l"),
    "rom": new Keyword("drinks", 700, "ml", false),
    "rosévin": new Keyword("drinks", 750, "ml"),
    "rødvin": new Keyword("drinks", 750, "ml"),
    "saftevand": new Keyword("drinks", 1, "l"),
    "smoothie": new Keyword("drinks", 250, "ml"),
    "snaps": new Keyword("drinks", 700, "ml"),
    "sodavand": new Keyword("drinks", 330, "ml"),
    "sparkling": new Keyword("drinks", 500, "ml"),
    "specialøl": new Keyword("drinks", 500, "ml"),
    "vin": new Keyword("drinks", 750, "ml", false),
    "vodka": new Keyword("drinks", 700, "ml"),
    "whiskey": new Keyword("drinks", 700, "ml"),
    "whisky": new Keyword("drinks", 700, "ml"),
    "øl": new Keyword("drinks", 330, "ml", false),

    // Bread
    "baguette": new Keyword("bread", 300, "g"),
    "boller": new Keyword("bread", 400, "g"),
    "bolle": new Keyword("bread", 80, "g", false),
    "brød": new Keyword("bread", 500, "g", false),
    "ciabatta": new Keyword("bread", 350, "g"),
    "focaccia": new Keyword("bread", 400, "g"),
    "franskbrød": new Keyword("bread", 500, "g"),
    "knækbrød": new Keyword("bread", 250, "g"),
    "rugbrød": new Keyword("bread", 500, "g"),
    "toast": new Keyword("bread", 500, "g", false),
    "tortilla": new Keyword("bread", 300, "g"),

    // Cupboard
    "curry": new Keyword("cupboard", 300, "g"),
    "fettuccine": new Keyword("cupboard", 500, "g"),
    "fusilli": new Keyword("cupboard", 500, "g"),
    "guacamole": new Keyword("cupboard", 200, "g"),
    "havregryn": new Keyword("cupboard", 1, "kg"),
    "hollandaise": new Keyword("cupboard", 250, "ml"),
    "honning": new Keyword("cupboard", 300, "g", false),
    "hummus": new Keyword("cupboard", 200, "g"),
    "hvedemel": new Keyword("cupboard", 1, "kg"),
    "instantkaffe": new Keyword("cupboard", 100, "g"),
    "kaffebønner": new Keyword("cupboard", 1, "kg"),
    "kaffe": new Keyword("cupboard", 500, "g", false),
    "kakao": new Keyword("cupboard", 500, "g"),
    "ketchup": new Keyword("cupboard", 500, "g"),
    "kiks": new Keyword("cupboard", 250, "g", false),
    "kopnudler": new Keyword("cupboard", 65, "g"),
    "lasagnebunde": new Keyword("cupboard", 500, "g"),
    "linguine": new Keyword("cupboard", 500, "g"),
    "macaroni": new Keyword("cupboard", 500, "g"),
    "marmelade": new Keyword("cupboard", 400, "g"),
    "mayonnaise": new Keyword("cupboard", 400, "g"),
    "mayo": new Keyword("cupboard", 400, "g", false),
    "mel": new Keyword("cupboard", 1, "kg", false),
    "mysli": new Keyword("cupboard", 500, "g"),
    "müslibar": new Keyword("cupboard", 50, "g"),
    "nudler": new Keyword("cupboard", 250, "g"),
    "nødder": new Keyword("cupboard", 200, "g"),
    "olivenolie": new Keyword("cupboard", 500, "ml"),
    "olie": new Keyword("cupboard", 500, "ml", false),
    "pasta": new Keyword("cupboard", 500, "g", false),
    "peber": new Keyword("cupboard", 50, "g", false),
    "penne": new Keyword("cupboard", 500, "g", false),
    "pesto": new Keyword("cupboard", 130, "g"),
    "rapsolie": new Keyword("cupboard", 1, "l"),
    "remoulade": new Keyword("cupboard", 400, "g"),
    "ris": new Keyword("cupboard", 1, "kg", false),
    "rugmel": new Keyword("cupboard", 1, "kg"),
    "salt": new Keyword("cupboard", 500, "g", false),
    "sennep": new Keyword("cupboard", 200, "g"),
    "spaghetti": new Keyword("cupboard", 500, "g"),
    "sukker": new Keyword("cupboard", 1, "kg"),
    "tacos": new Keyword("cupboard", 150, "g"),
    "tebreve": new Keyword("cupboard", 50, "g"),
    "te": new Keyword("cupboard", 100, "g", false),

    // Semi-prepared
    "burger": new Keyword("semiprepared", 200, "g"),
    "burrito": new Keyword("semiprepared", 250, "g"),
    "butterdej": new Keyword("semiprepared", 300, "g"),
    "dej": new Keyword("semiprepared", 400, "g", false),
    "falafel": new Keyword("semiprepared", 200, "g"),
    "forårsruller": new Keyword("semiprepared", 400, "g"),
    "færdigret": new Keyword("semiprepared", 400, "g"),
    "lasagne": new Keyword("semiprepared", 500, "g"),
    "nudelret": new Keyword("semiprepared", 350, "g"),
    "panini": new Keyword("semiprepared", 200, "g"),
    "pirogger": new Keyword("semiprepared", 300, "g"),
    "pizza": new Keyword("semiprepared", 350, "g", false),
    "pommes frites": new Keyword("semiprepared", 750, "g"),
    "pålæg": new Keyword("semiprepared", 100, "g"),
    "sandwich": new Keyword("semiprepared", 200, "g"),
    "sushi": new Keyword("semiprepared", 300, "g"),
    "tapas": new Keyword("semiprepared", 300, "g"),
    "tærte": new Keyword("semiprepared", 300, "g", false),
    "wok": new Keyword("semiprepared", 500, "g", false),

    // Dessert
    "brownie": new Keyword("dessert", 200, "g"),
    "brunkager": new Keyword("dessert", 200, "g"),
    "cheesecake": new Keyword("dessert", 150, "g"),
    "chips": new Keyword("dessert", 175, "g", false),
    "chokoladebar": new Keyword("dessert", 50, "g"),
    "chokoladekage": new Keyword("dessert", 400, "g"),
    "chokolade": new Keyword("dessert", 100, "g"),
    "citronmåne": new Keyword("dessert", 350, "g"),
    "croissant": new Keyword("dessert", 100, "g"),
    "isbar": new Keyword("dessert", 250, "ml"),
    "iskasse": new Keyword("dessert", 500, "g"),
    "is": new Keyword("dessert", 500, "ml", false),
    "kage": new Keyword("dessert", 350, "g", false),
    "kager": new Keyword("dessert", 300, "g", false),
    "kanelsnegl": new Keyword("dessert", 100, "g"),
    "lagkage": new Keyword("dessert", 800, "g"),
    "lakrids": new Keyword("dessert", 150, "g"),
    "mousse": new Keyword("dessert", 150, "g"),
    "muffin": new Keyword("dessert", 100, "g"),
    "pandekager": new Keyword("dessert", 300, "g"),
    "pebernødder": new Keyword("dessert", 200, "g"),
    "romkugle": new Keyword("dessert", 100, "g"),
    "slikpose": new Keyword("dessert", 200, "g"),
    "slik": new Keyword("dessert", 100, "g", false),
    "småkager": new Keyword("dessert", 200, "g"),
    "tiramisu": new Keyword("dessert", 150, "g"),
    "vingummi": new Keyword("dessert", 150, "g"),
    "wienerbrød": new Keyword("dessert", 200, "g"),
};

// Pre-sorted longest-first so specific compounds match before shorter roots
const sortedBuiltinKeywords = Object.entries(keywords).sort((a, b) => b[0].length - a[0].length);

let userKeywords = loadUserKeywords();

function loadUserKeywords() {
    const parsed = safeGetJsonStorage(STORAGE_KEY_USER_KEYWORDS, null);
    if (!parsed || typeof parsed !== "object") return {};
    const clean = {};
    for (const [term, val] of Object.entries(parsed)) {
        if (!term || !val?.category) continue;
        clean[term.toLowerCase()] = new Keyword(
            val.category,
            Number(val.sizeGuess) > 0 ? Number(val.sizeGuess) : 1,
            val.unit || "piece",
            val.combined !== false
        );
    }
    return clean;
}

function persistUserKeywords() {
    safeSetStorage(STORAGE_KEY_USER_KEYWORDS, JSON.stringify(userKeywords));
}

function saveUserKeyword(term, category, sizeGuess, unit, combined = true) {
    const key = term.trim().toLowerCase();
    if (!key) return false;
    userKeywords[key] = new Keyword(category, Number(sizeGuess) > 0 ? Number(sizeGuess) : 1, unit || "piece", Boolean(combined));
    persistUserKeywords();
    return true;
}

function deleteUserKeyword(term) {
    const key = term.trim().toLowerCase();
    if (!Object.hasOwn(userKeywords, key)) return false;
    delete userKeywords[key];
    persistUserKeywords();
    return true;
}

function textMatchesKeyword(text, term, combined) {
    if (combined) return text.includes(term);
    return text.replace(/[^a-z0-9æøåéüö]+/gi, " ").trim().split(/\s+/).includes(term);
}

/**
 * Finds the best matching keyword entry for a product (user-defined rules first, then built-ins).
 * @param {Product} prod
 * @returns {{ term: string, entry: Keyword, isUser: boolean } | null}
 */
function findMatchingKeyword(prod) {
    const text = productSearchString(prod);
    const sortedUser = Object.entries(userKeywords).sort((a, b) => b[0].length - a[0].length);
    for (const [term, entry] of sortedUser) {
        if (textMatchesKeyword(text, term, entry.combined)) {
            return { term, entry, isUser: true };
        }
    }
    for (const [term, entry] of sortedBuiltinKeywords) {
        if (textMatchesKeyword(text, term, entry.combined)) {
            return { term, entry, isUser: false };
        }
    }
    return null;
}

/**
 * Extracts a clean suggested keyword starting from a product title.
 * @param {string} title
 */
function suggestKeywordFromTitle(title) {
    const cleaned = (title ?? "")
        .toLowerCase()
        .replace(/\b\d+(?:[.,]\d+)?\s*(?:kg|g|ml|cl|dl|l|stk\.?|pk\.?|x)\b/gi, " ")
        .replace(/[^a-zæøåéüö\s-]/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
    const tokens = cleaned.split(" ").filter(t => t.length >= 2);
    return tokens.slice(0, 2).join(" ") || (title ?? "").trim().toLowerCase();
}