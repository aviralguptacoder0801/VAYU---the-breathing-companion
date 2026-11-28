import { useCallback, useEffect, useRef, useState } from 'react';
import { CITY_PRESETS } from '../data/presets';
import { fetchAirQualityByCity } from '../services/api';
import type { AirQualityData } from '../types';

export interface ResolvedCityMetadata {
  city: string;
  country: string;
  latitude?: number;
  longitude?: number;
}

export interface UseAirQualityResult {
  airQuality: AirQualityData;
  loadingAir: boolean;
  airError: string | null;
  fetchCityAirQuality: (cityName: string) => Promise<void>;
}

/**
 * Manages live air-quality telemetry fetching, AbortController cancellation,
 * and automatic seasonal winter preset fallback for a household's active city.
 */
export function useAirQuality(
  initialCity: string,
  onLocationResolved: (location: ResolvedCityMetadata) => void
): UseAirQualityResult {
  const [airQuality, setAirQuality] = useState<AirQualityData>(() => {
    const match = CITY_PRESETS.find((p) => p.city.toLowerCase() === initialCity.toLowerCase());
    return match ? match.fallbackAir : CITY_PRESETS[0].fallbackAir;
  });
  const [loadingAir, setLoadingAir] = useState(false);
  const [airError, setAirError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const initialCityRef = useRef(initialCity);
  const onLocationResolvedRef = useRef(onLocationResolved);

  useEffect(() => {
    onLocationResolvedRef.current = onLocationResolved;
  }, [onLocationResolved]);

  const fetchCityAirQuality = useCallback(async (cityName: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoadingAir(true);
    setAirError(null);
    try {
      const data = await fetchAirQualityByCity(cityName, controller.signal);
      if (controller.signal.aborted) return;

      setAirQuality(data);
      onLocationResolvedRef.current({
        city: data.city,
        country: data.country,
        latitude: data.latitude,
        longitude: data.longitude,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const preset = CITY_PRESETS.find((p) => p.city.toLowerCase() === cityName.toLowerCase());
      if (preset) {
        setAirQuality(preset.fallbackAir);
        onLocationResolvedRef.current({
          city: preset.city,
          country: preset.country,
        });
      } else {
        setAirError(
          err instanceof Error ? err.message : `Could not fetch air quality for ${cityName}.`
        );
      }
    } finally {
      if (abortRef.current === controller) {
        setLoadingAir(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchCityAirQuality(initialCityRef.current);
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchCityAirQuality]);

  return { airQuality, loadingAir, airError, fetchCityAirQuality };
}
