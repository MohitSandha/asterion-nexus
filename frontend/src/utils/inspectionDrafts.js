const databaseName = "asterion-nexus-offline";
const storeName = "inspection-drafts";

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(databaseName, 1);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(storeName)) {
                db.createObjectStore(storeName, { keyPath: "key" });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function transact(mode, operation) {
    const db = await openDatabase();
    try {
        return await new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, mode);
            let result;
            transaction.oncomplete = () => resolve(result);
            transaction.onerror = event => reject(transaction.error || event.target.error || new Error("Storage transaction failed"));
            transaction.onabort = () => reject(transaction.error || new Error("Storage transaction aborted"));
            operation(transaction.objectStore(storeName), value => { result = value; });
        });
    } finally {
        db.close();
    }
}

export const draftKey = (personId, projectId, inspectionId) =>
    JSON.stringify([personId, projectId, inspectionId]);

export function getDraft(key) {
    return transact("readonly", (store, setResult) => {
        const request = store.get(key);
        request.onsuccess = () => setResult(request.result ?? null);
    });
}

// Only one queued draft per user, project and inspection. Never overwrite a
// previously queued payload, even when a second browser tab tries to save.
export function addDraft(draft) {
    return transact("readwrite", store => { store.add(draft); });
}

function changeDraft(key, idempotencyKey, change) {
    return transact("readwrite", (store, setResult) => {
        const request = store.get(key);
        request.onsuccess = () => {
            const current = request.result;
            if (!current || current.idempotencyKey !== idempotencyKey) {
                setResult(false);
                return;
            }
            change(store, current);
            setResult(true);
        };
    });
}

export function removeDraft(key, idempotencyKey) {
    return changeDraft(key, idempotencyKey, store => store.delete(key));
}

export function markDraftConflict(key, idempotencyKey) {
    return changeDraft(key, idempotencyKey,
        (store, current) => store.put({ ...current, status: "conflict" }));
}
