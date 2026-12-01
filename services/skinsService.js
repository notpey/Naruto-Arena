// The Black Market skin catalog, kept in app state (the host has no persistent disk).
const STATE_KEY = 'black_market_skins';

module.exports = function createSkinsService({ getAppState } = {}) {
    let cache = null;

    const collection = () => (typeof getAppState === 'function' ? getAppState() : null);

    async function loadCatalog() {
        const store = collection();
        if (store) {
            try {
                const doc = await store.findOne({ key: STATE_KEY });
                cache = Array.isArray(doc?.skins) ? doc.skins : (cache || []);
                return cache;
            } catch (error) {
                console.error('Failed to load Black Market skins:', error);
            }
        }
        return cache || [];
    }

    async function saveCatalog(skins, updatedBy = '') {
        const store = collection();
        if (!store) throw new Error('Skin storage is unavailable.');
        const list = Array.isArray(skins) ? skins : [];
        await store.updateOne(
            { key: STATE_KEY },
            { $set: { key: STATE_KEY, skins: list, updatedAt: new Date(), updatedBy } },
            { upsert: true }
        );
        cache = list;
        return list;
    }

    async function findSkin(skinId) {
        return (await loadCatalog()).find((skin) => skin && skin.id === skinId) || null;
    }

    async function upsertSkin(skin, updatedBy) {
        const list = (await loadCatalog()).filter((entry) => entry && entry.id !== skin.id);
        list.push(skin);
        await saveCatalog(list, updatedBy);
        return skin;
    }

    async function deleteSkin(skinId, updatedBy) {
        const list = (await loadCatalog()).filter((entry) => entry && entry.id !== skinId);
        await saveCatalog(list, updatedBy);
        return true;
    }

    return { loadCatalog, saveCatalog, findSkin, upsertSkin, deleteSkin };
};

module.exports.STATE_KEY = STATE_KEY;
