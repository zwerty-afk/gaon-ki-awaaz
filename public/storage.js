let connection;

function database() {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('gaon-field-notebook', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('drafts', {keyPath: 'id'});
      request.result.createObjectStore('audio', {keyPath: 'id'});
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return connection;
}

async function operation(store, mode, run) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = run(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const listDrafts = () => operation('drafts', 'readonly', store => store.getAll());
export const putDraft = draft => operation('drafts', 'readwrite', store => store.put(draft));
export const getAudio = id => operation('audio', 'readonly', store => store.get(id));
export const putAudio = audio => operation('audio', 'readwrite', store => store.put(audio));
export const removeAudio = id => operation('audio', 'readwrite', store => store.delete(id));
