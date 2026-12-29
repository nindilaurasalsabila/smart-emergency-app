import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BehaviorSubject,
  combineLatest,
  of,
  Subscription,
} from 'rxjs';
import {
  debounceTime,
  delay,
  distinctUntilChanged,
  map,
  switchMap,
  tap,
} from 'rxjs/operators';

import type { Hospital } from '../data/hospitals';

export type CityFilter = 'Semua' | 'Pasuruan' | 'Malang' | 'Surabaya';

export const CITY_FILTERS: CityFilter[] = [
  'Semua',
  'Pasuruan',
  'Malang',
  'Surabaya',
];

interface SearchCriteria {
  query: string;
  city: CityFilter;
}

/**
 * Reactive RxJS search & city-filter pipeline using
 * debounceTime, distinctUntilChanged, and switchMap.
 */
export default function useHospitalSearchPipeline(
  hospitals: Hospital[]
) {
  const [searchQuery, setSearchQueryState] = useState('');
  const [cityFilter, setCityFilterState] =
    useState<CityFilter>('Semua');
  const [filteredHospitals, setFilteredHospitals] =
    useState<Hospital[]>(hospitals);
  const [isSearching, setIsSearching] = useState(false);

  const querySubjectRef = useRef(new BehaviorSubject<string>(''));
  const citySubjectRef = useRef(
    new BehaviorSubject<CityFilter>('Semua')
  );
  const hospitalsRef = useRef<Hospital[]>(hospitals);
  hospitalsRef.current = hospitals;

  const setSearchQuery = useCallback((text: string) => {
    setSearchQueryState(text);
    querySubjectRef.current.next(text);
  }, []);

  const setCityFilter = useCallback((city: CityFilter) => {
    setCityFilterState(city);
    citySubjectRef.current.next(city);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQueryState('');
    setCityFilterState('Semua');
    querySubjectRef.current.next('');
    citySubjectRef.current.next('Semua');
  }, []);

  useEffect(() => {
    const query$ = querySubjectRef.current.pipe(
      map((q) => q.trim().toLowerCase()),
      debounceTime(300),
      distinctUntilChanged()
    );

    const city$ = citySubjectRef.current.pipe(distinctUntilChanged());

    const subscription: Subscription = combineLatest([
      query$,
      city$,
    ])
      .pipe(
        map(([query, city]): SearchCriteria => ({ query, city })),
        tap(() => setIsSearching(true)),
        switchMap(({ query, city }) => {
          const source = hospitalsRef.current;
          const matched = source.filter((hospital) => {
            const matchesCity =
              city === 'Semua' || hospital.city === city;

            if (!matchesCity) return false;
            if (!query) return true;

            return (
              hospital.name.toLowerCase().includes(query) ||
              hospital.address.toLowerCase().includes(query) ||
              hospital.city.toLowerCase().includes(query)
            );
          });

          // Brief async emission so switchMap cancels stale searches
          return of(matched).pipe(delay(80));
        })
      )
      .subscribe({
        next: (results) => {
          setFilteredHospitals(results);
          setIsSearching(false);
        },
        error: (err) => {
          console.error('RxJS search pipeline error:', err);
          setIsSearching(false);
        },
      });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Keep results synced if source hospital list updates
  useEffect(() => {
    querySubjectRef.current.next(querySubjectRef.current.getValue());
  }, [hospitals]);

  useEffect(() => {
    const querySubject = querySubjectRef.current;
    const citySubject = citySubjectRef.current;
    return () => {
      querySubject.complete();
      citySubject.complete();
    };
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    cityFilter,
    setCityFilter,
    resetFilters,
    filteredHospitals,
    isSearching,
  };
}
