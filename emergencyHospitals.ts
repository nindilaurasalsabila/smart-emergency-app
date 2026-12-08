import { Coordinates } from './haversine';

export type IgdStatus = 'Tersedia' | 'Sibuk' | 'Penuh';

export interface EmergencyFacility extends Coordinates {
  id: string;
  name: string;
  category: 'RS Tipe C' | 'RS Tipe B' | 'RS Tipe A' | 'Klinik IGD';
  address: string;
  phone: string;
  igdStatus: IgdStatus;
}

export const PRIMARY_EMERGENCY_HOSPITAL: EmergencyFacility = {
  id: 'rs-umm',
  name: 'RS UMM (IGD 24 Jam)',
  category: 'RS Tipe C',
  address: 'Jl. Raya Tlogomas No. 45, Malang',
  phone: '(0341) 561666',
  latitude: -7.923,
  longitude: 112.5975,
  igdStatus: 'Tersedia',
};

/**
 * Dataset fasilitas kesehatan darurat lokal untuk pencarian reaktif & Offline Fallback.
 */
export const EMERGENCY_FACILITIES: EmergencyFacility[] = [
  PRIMARY_EMERGENCY_HOSPITAL,
  {
    id: 'klinik-umm',
    name: 'Klinik Pratama UMM (Kampus III)',
    category: 'Klinik IGD',
    address: 'Jl. Raya Tlogomas No. 246, Malang',
    phone: '(0341) 464318',
    latitude: -7.921,
    longitude: 112.599,
    igdStatus: 'Tersedia',
  },
  {
    id: 'rsi-unisma',
    name: 'RSI Unisma Malang (IGD)',
    category: 'RS Tipe C',
    address: 'Jl. MT. Haryono No. 139, Dinoyo, Malang',
    phone: '(0341) 551356',
    latitude: -7.9396,
    longitude: 112.6078,
    igdStatus: 'Sibuk',
  },
  {
    id: 'rsub',
    name: 'RS Universitas Brawijaya (RSUB)',
    category: 'RS Tipe C',
    address: 'Jl. Soekarno Hatta, Lowokwaru, Malang',
    phone: '(0341) 403000',
    latitude: -7.9437,
    longitude: 112.6177,
    igdStatus: 'Tersedia',
  },
  {
    id: 'rsud-saiful-anwar',
    name: 'RSUD Dr. Saiful Anwar (IGD Pusat)',
    category: 'RS Tipe A',
    address: 'Jl. Jaksa Agung Suprapto No. 2, Malang',
    phone: '(0341) 362101',
    latitude: -7.9722,
    longitude: 112.6319,
    igdStatus: 'Sibuk',
  },
];
