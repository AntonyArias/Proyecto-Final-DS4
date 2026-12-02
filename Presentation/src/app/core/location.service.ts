import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

@Injectable({providedIn: 'root'})
export class LocationService {
  async current(): Promise<{lat: number; lng: number}> {
    let position: {coords: {latitude: number; longitude: number}};
    if (Capacitor.isNativePlatform()) {
      let permission = await Geolocation.checkPermissions();
      if (permission.location !== 'granted' && permission.coarseLocation !== 'granted') {
        permission = await Geolocation.requestPermissions({permissions: ['location']});
      }
      if (permission.location !== 'granted' && permission.coarseLocation !== 'granted') {
        throw new Error('Permite la ubicación en los ajustes de la aplicación para capturar el GPS.');
      }
      position = await this.bounded(Geolocation.getCurrentPosition({enableHighAccuracy: true, timeout: 15000, maximumAge: 0}));
    } else {
      if (!navigator.geolocation) throw new Error('Este dispositivo no ofrece geolocalización.');
      position = await this.bounded(new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {enableHighAccuracy: true, timeout: 15000, maximumAge: 0});
      }));
    }
    const lat = position.coords.latitude, lng = position.coords.longitude;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      throw new Error('El dispositivo no devolvió coordenadas válidas. Intenta nuevamente.');
    }
    return {lat, lng};
  }

  private async bounded<T>(operation: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([operation, new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('No se obtuvo ubicación a tiempo. Activa la ubicación del teléfono e intenta en un lugar con mejor señal.')), 20000);
      })]);
    } finally { if (timer) clearTimeout(timer); }
  }
}
