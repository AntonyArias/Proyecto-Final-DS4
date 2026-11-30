import { Injectable } from '@angular/core';
export interface QueuedPhoto { uuid: string; name: string; type: string; blob: Blob; }
export interface QueuedVisit { uuid: string; owner_id: string; proyecto_id: number; fecha_captura: string; observaciones: string; latitud: number; longitud: number; photos: QueuedPhoto[]; queued_at: string; }
const DB_NAME='gestion-forestal-offline'; const STORE='visitas';
@Injectable({providedIn:'root'})
export class OfflineQueueService {
  private db(): Promise<IDBDatabase> { return new Promise((resolve,reject)=>{const request=indexedDB.open(DB_NAME,1);request.onupgradeneeded=()=>request.result.createObjectStore(STORE,{keyPath:'uuid'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);}); }
  async all():Promise<QueuedVisit[]>{const db=await this.db();return new Promise((resolve,reject)=>{const req=db.transaction(STORE,'readonly').objectStore(STORE).getAll();req.onsuccess=()=>resolve(req.result as QueuedVisit[]);req.onerror=()=>reject(req.error);});}
  async put(visit:QueuedVisit):Promise<void>{const db=await this.db();return new Promise((resolve,reject)=>{const req=db.transaction(STORE,'readwrite').objectStore(STORE).put(visit);req.onsuccess=()=>resolve();req.onerror=()=>reject(req.error);});}
  async remove(uuid:string):Promise<void>{const db=await this.db();return new Promise((resolve,reject)=>{const req=db.transaction(STORE,'readwrite').objectStore(STORE).delete(uuid);req.onsuccess=()=>resolve();req.onerror=()=>reject(req.error);});}
}
