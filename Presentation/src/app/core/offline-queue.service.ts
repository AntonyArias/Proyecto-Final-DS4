import { Injectable } from '@angular/core';
export interface QueuedPhoto { uuid: string; name: string; type: string; blob: Blob; }
export interface QueuedVisit { uuid: string; owner_id: string; proyecto_id: number; fecha_captura: string; observaciones: string; latitud: number; longitud: number; photos: QueuedPhoto[]; queued_at: string; }
const DB_NAME='gestion-forestal-offline'; const STORE='visitas';
@Injectable({providedIn:'root'})
export class OfflineQueueService {
  private db(): Promise<IDBDatabase> { return new Promise((resolve,reject)=>{const request=indexedDB.open(DB_NAME,1);request.onupgradeneeded=()=>request.result.createObjectStore(STORE,{keyPath:'uuid'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);}); }
  private async transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.db();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      // Una petición exitosa todavía puede pertenecer a una transacción que termine abortada.
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onabort = () => { db.close(); reject(tx.error || request.error || new Error('No se pudo confirmar el almacenamiento local.')); };
      tx.onerror = () => { db.close(); reject(tx.error || request.error); };
    });
  }
  all(): Promise<QueuedVisit[]> { return this.transaction('readonly', store => store.getAll()); }
  async put(visit: QueuedVisit): Promise<void> { await this.transaction('readwrite', store => store.put(visit)); }
  async remove(uuid: string): Promise<void> { await this.transaction('readwrite', store => store.delete(uuid)); }
}
