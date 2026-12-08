import { useCallback, useEffect, useRef, useState } from 'react';
import { BehaviorSubject, from, of } from 'rxjs';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  switchMap,
  tap,
} from 'rxjs/operators';
import { EMERGENCY_FACILITIES, EmergencyFacility } from '../emergencyHospitals';

export type FacilityFilter = 'Semua' | 'RS' | 'Klinik';

interface SearchCriteria {
  query: string;
  filter: FacilityFilter;
}

interface SearchResponse {
  items: EmergencyFacility[];
  fromCache: boolean;
}

const filterLocalFacilities = ({ query, filter }: SearchCriteria): EmergencyFacility[] => {
  const normalized = query.trim().toLowerCase();

  return EMERGENCY_FACILITIES.filter((item) => {
    const matchesFilter =
      filter === 'Semua' ||
      (filter === 'RS' && item.category.startsWith('RS')) ||
      (filter === 'Klinik' && item.category.includes('Klinik'));

    if (!matchesFilter) return false;
    if (!normalized) return true;

    return (
      item.name.toLowerCase().includes(normalized) ||
      item.category.toLowerCase().includes(normalized) ||
      item.address.toLowerCase().includes(normalized)
    );
  });
};

async function queryFacilities(
  criteria: SearchCriteria,
  isOffline: boolean
): Promise<SearchResponse> {
  if (isOffline) {
    return {
      items: filterLocalFacilities(criteria),
      fromCache: true,
    };
  }

  // Simulasi latency pencarian/filter online; switchMap membatalkan request sebelumnya
  await new Promise((resolve) => setTimeout(resolve, 160));
  return {
    items: filterLocalFacilities(criteria),
    fromCache: false,
  };
}

/**
 * Pertemuan 11 (Milestone 3):
 * RxJS Pipeline (debounceTime -> distinctUntilChanged -> switchMap)
 * untuk pencarian & filter dengan Graceful Offline Fallback.
 */
export function useHospitalSearchPipeline(isOffline: boolean) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<FacilityFilter>('Semua');
  const [results, setResults] = useState<EmergencyFacility[]>(EMERGENCY_FACILITIES);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isFromCache, setIsFromCache] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const subjectRef = useRef<BehaviorSubject<SearchCriteria> | null>(null);
  const isOfflineRef = useRef<boolean>(isOffline);

  useEffect(() => {
    isOfflineRef.current = isOffline;
    if (subjectRef.current) {
      subjectRef.current.next(subjectRef.current.getValue());
    }
  }, [isOffline]);

  useEffect(() => {
    const subject$ = new BehaviorSubject<SearchCriteria>({
      query: '',
      filter: 'Semua',
    });
    subjectRef.current = subject$;

    const subscription = subject$
      .pipe(
        map((criteria) => ({
          query: criteria.query.trim(),
          filter: criteria.filter,
        })),
        debounceTime(300),
        distinctUntilChanged(
          (prev, curr) => prev.query === curr.query && prev.filter === curr.filter
        ),
        tap(() => {
          setIsSearching(true);
          setSearchError(null);
        }),
        switchMap((criteria) =>
          from(queryFacilities(criteria, isOfflineRef.current)).pipe(
            catchError((err) => {
              console.warn('Search pipeline fallback to local cache:', err);
              setSearchError('Pencarian online gagal. Menampilkan data RS lokal.');
              return of<SearchResponse>({
                items: filterLocalFacilities(criteria),
                fromCache: true,
              });
            })
          )
        )
      )
      .subscribe({
        next: ({ items, fromCache }) => {
          setResults(items);
          setIsFromCache(fromCache);
          setIsSearching(false);
        },
        error: (err) => {
          console.error('Unhandled RxJS search error:', err);
          setResults(EMERGENCY_FACILITIES);
          setIsFromCache(true);
          setIsSearching(false);
        },
      });

    return () => {
      subscription.unsubscribe();
      subject$.complete();
      subjectRef.current = null;
    };
  }, []);

  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);
    if (subjectRef.current) {
      const current = subjectRef.current.getValue();
      subjectRef.current.next({ ...current, query: text });
    }
  }, []);

  const handleFilterChange = useCallback((filter: FacilityFilter) => {
    setSelectedFilter(filter);
    if (subjectRef.current) {
      const current = subjectRef.current.getValue();
      subjectRef.current.next({ ...current, filter });
    }
  }, []);

  return {
    searchQuery,
    selectedFilter,
    results,
    isSearching,
    isFromCache,
    searchError,
    handleSearchChange,
    handleFilterChange,
  };
}
