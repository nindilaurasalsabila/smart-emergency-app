
export interface Hospital {
  id: string;
  name: string;
  address: string;
  city: 'Pasuruan' | 'Malang' | 'Surabaya';
}

export const hospitals: Hospital[] = [
  // =====================================================
  // KOTA DAN KABUPATEN PASURUAN
  // Sumber: Pemkab Pasuruan dan Pemkot Pasuruan
  // =====================================================

  {
    id: 'pas-001',
    name: 'RSUD dr. R. Soedarsono',
    address: 'Jl. Dokter Wahidin Sudiro Husodo No. 1-4, Purutrejo, Purworejo, Kota Pasuruan, Jawa Timur, Indonesia',
    city: 'Pasuruan',
  },
  {
    id: 'pas-002',
    name: 'RSUD Bangil',
    address: 'Jl. Raya Raci - Bangil, Balungbendo, Masangan, Bangil, Kabupaten Pasuruan, Jawa Timur 67153, Indonesia',
    city: 'Pasuruan',
  },
  {
    id: 'pas-003',
    name: 'RSI Masyithoh',
    address: 'Jl. A. Yani No. 6-7, Kauman, Bangil, Kabupaten Pasuruan, Jawa Timur 67153, Indonesia',
    city: 'Pasuruan',
  },
  {
    id: 'pas-004',
    name: 'RS Prima Husada Sukorejo',
    address: 'Jl. Raya Surabaya - Malang KM 54, Lemahbang, Sukorejo, Kabupaten Pasuruan, Jawa Timur 67161, Indonesia',
    city: 'Pasuruan',
  },
  {
    id: 'pas-005',
    name: 'RS Mitra Sehat Medika',
    address: 'Jl. Raya Bypass Pandaan No. 6, Karang Jati, Pandaan, Kabupaten Pasuruan, Jawa Timur 67156, Indonesia',
    city: 'Pasuruan',
  },
  {
    id: 'pas-006',
    name: 'RS Sahabat',
    address: 'Jl. Raya Surabaya - Malang KM 50, Sukorejo, Kabupaten Pasuruan, Jawa Timur 67161, Indonesia',
    city: 'Pasuruan',
  },
  {
    id: 'pas-007',
    name: 'RS Asih Abyakta',
    address: 'Jl. Raya Surabaya - Malang KM 42 No. 88, Kepulungan, Gempol, Kabupaten Pasuruan, Jawa Timur 67155, Indonesia',
    city: 'Pasuruan',
  },
  {
    id: 'pas-008',
    name: 'RSUD Grati',
    address: 'Jl. Raya Ranu Klindungan No. 199, Grati, Kabupaten Pasuruan, Jawa Timur 67184, Indonesia',
    city: 'Pasuruan',
  },

  // =====================================================
  // KOTA MALANG
  // Sumber: Pemerintah Kota Malang dan Dinas Kesehatan
  // =====================================================

  {
    id: 'mlg-001',
    name: 'RSUD Dr. Saiful Anwar',
    address: 'Jl. Jaksa Agung Suprapto No. 2, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-002',
    name: 'RS Tk. II dr. Soepraoen',
    address: 'Jl. S. Supriadi No. 22, Sukun, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-003',
    name: 'RS Panti Nirmala',
    address: 'Jl. Kebalen Wetan No. 2-8, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-004',
    name: 'RS Panti Waluya Sawahan',
    address: 'Jl. Nusakambangan No. 56, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-005',
    name: 'RS Lavalette',
    address: 'Jl. W.R. Supratman No. 10, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-006',
    name: 'RSI Aisyiyah Malang',
    address: 'Jl. Sulawesi No. 16, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-007',
    name: 'RS Islam Malang (RSI Unisma)',
    address: 'Jl. M.T. Haryono No. 139, Lowokwaru, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-008',
    name: 'RS Permata Bunda',
    address: 'Jl. Soekarno Hatta No. 75, Lowokwaru, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-009',
    name: 'RS Hermina Tangkubanprahu',
    address: 'Jl. Tangkubanprahu No. 31-33, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-010',
    name: 'Persada Hospital',
    address: 'Jl. Panji Suroso, Araya Business Center Kav. II-IV, Blimbing, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-011',
    name: 'RSUD Kota Malang',
    address: 'Jl. Rajasa No. 27, Bumiayu, Kedungkandang, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-012',
    name: 'RS Universitas Brawijaya',
    address: 'Jl. Soekarno Hatta, Jatimulyo, Lowokwaru, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-013',
    name: 'RSIA Husada Bunda',
    address: 'Jl. Pahlawan Trip No. 2, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-014',
    name: 'RSIA Muhammadiyah Malang',
    address: 'Jl. KH. Wahid Hasyim No. 26-30, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-015',
    name: 'RSIA Mardi Waloeja Kauman',
    address: 'Jl. Kauman No. 23, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-016',
    name: 'RSIA Puri',
    address: 'Jl. Taman Slamet No. 20, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-017',
    name: 'RSIA Permata Hati',
    address: 'Jl. Danau Toba E-VI No. 17-18, Kedungkandang, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-018',
    name: 'RSIA Puri Bunda',
    address: 'Jl. Simpang Sulfat Utara No. 60A, Blimbing, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-019',
    name: 'RSIA Mardi Waloeja Rampal',
    address: 'Jl. W.R. Supratman No. 1, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-020',
    name: 'RSIA Mutiara Bunda',
    address: 'Jl. Ciujung No. 19, Blimbing, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-021',
    name: 'RSIA Melati Husada',
    address: 'Jl. Kawi No. 32, Klojen, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-022',
    name: 'RSIA Galeri Candra',
    address: 'Jl. Bunga Andong No. 3, Lowokwaru, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-023',
    name: 'Rumkitban 05.08.02 Malang',
    address: 'Jl. Panglima Sudirman E.20, Blimbing, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-024',
    name: 'RSIA Refa Husada',
    address: 'Jl. Mayjen Sungkono No. 9, Tlogowaru, Kedungkandang, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },
  {
    id: 'mlg-025',
    name: 'RSK Onkologi Sentani',
    address: 'Jl. Raya Danau Sentani H3 A40, Kedungkandang, Kota Malang, Jawa Timur, Indonesia',
    city: 'Malang',
  },

  // =====================================================
  // KOTA SURABAYA
  // Sumber: Direktori rumah sakit Pemerintah Kota Surabaya
  // Sebagian entri perlu pengecekan status operasional terbaru.
  // =====================================================

  {
    id: 'sby-001',
    name: 'RS Adi Husada Kapasari',
    address: 'Jl. Kapasari No. 97-101, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-002',
    name: 'RS Al-Irsyad',
    address: 'Jl. KH. Mas Mansyur No. 210-214, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-003',
    name: 'RS Adi Husada Undaan Wetan',
    address: 'Jl. Undaan Wetan No. 40-44, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-004',
    name: 'RSAL Dr. Ramelan',
    address: 'Jl. Gadung No. 1, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-005',
    name: 'RS Bhakti Rahayu',
    address: 'Jl. Ketintang Madya I No. 16, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-006',
    name: 'RS Brawijaya',
    address: 'Jl. Ksatrian No. 17, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-007',
    name: 'RS Bunda',
    address: 'Jl. Kandangan No. 23-24, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-008',
    name: 'RS Darmo',
    address: 'Jl. Raya Darmo No. 90, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-009',
    name: 'RS Dr. Soepomo',
    address: 'Jl. Laksda M. Nazir No. 56, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-010',
    name: 'RS Gotong Royong',
    address: 'Jl. Semampir Indah No. 97, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-011',
    name: 'RS Griya Husada',
    address: 'Jl. Bubutan No. 93, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-012',
    name: 'RS Husada Utama',
    address: 'Jl. Mayjen Prof. Dr. Moestopo, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-013',
    name: 'RS Islam Surabaya',
    address: 'Jl. A. Yani No. 2-4, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-014',
    name: 'RS Islam Jemursari',
    address: 'Jl. Jemursari No. 51-57, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-015',
    name: 'RSI Darus Syifa',
    address: 'Jl. Benowo No. 5, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-016',
    name: 'RS Karang Tembok',
    address: 'Jl. Karang Tembok, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-017',
    name: 'RS Mardi Santosa',
    address: 'Jl. Demak No. 443, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-018',
    name: 'RS Marinir',
    address: 'Jl. Golf No. 1, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-019',
    name: 'RS Mitra Keluarga',
    address: 'Jl. Satelit Indah II, Darmo Satelit, Sukomanunggal, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-020',
    name: 'RS Muhammadiyah Surabaya',
    address: 'Jl. KH. Mas Mansyur No. 180-182, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-021',
    name: 'RS Muji Rahayu',
    address: 'Jl. Raya Manukan Wetan No. 68-68A, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-022',
    name: 'RS Mukti Mulia',
    address: 'Jl. Kayon No. 1-5, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-023',
    name: 'RS PHC Surabaya',
    address: 'Jl. Kalianget No. 1-2, Tanjung Perak, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-024',
    name: 'RS Bhayangkara Surabaya',
    address: 'Jl. A. Yani, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-025',
    name: 'Siloam Hospitals Surabaya',
    address: 'Jl. Raya Gubeng No. 70, Gubeng, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-026',
    name: 'RS Surabaya Internasional',
    address: 'Jl. Nginden Intan Barat, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-027',
    name: 'RS Surabaya Medical Service',
    address: 'Jl. Kapuas No. 2, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-028',
    name: 'RS TNI AU',
    address: 'Jl. Serayu No. 1, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-029',
    name: 'RS Wijaya',
    address: 'Jl. Raya Menganti No. 398, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-030',
    name: 'RS William Booth',
    address: 'Jl. Diponegoro No. 34, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-031',
    name: 'RS Wiyung Sejahtera',
    address: 'Jl. Karangan PDAM No. 1-3, Wiyung, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-032',
    name: 'RS RKZ Surabaya',
    address: 'Jl. Diponegoro No. 51, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-033',
    name: 'RSU Haji Surabaya',
    address: 'Jl. Manyar Kertoadi, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-034',
    name: 'RSUD Bhakti Dharma Husada',
    address: 'Jl. Raya Kendung No. 115-117, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-035',
    name: 'RSUD Dr. Moh. Soewandhie',
    address: 'Jl. Tambakrejo No. 45-47, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-036',
    name: 'RSUD Dr. Soetomo',
    address: 'Jl. Mayjen Prof. Dr. Moestopo No. 6-8, Gubeng, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-037',
    name: 'RS Mata Undaan',
    address: 'Jl. Undaan Kulon No. 19, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-038',
    name: 'RS Onkologi Surabaya',
    address: 'Jl. Arif Rahman Hakim No. 184, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-039',
    name: 'RSIA IBI Surabaya',
    address: 'Jl. Dupak No. 15A, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-040',
    name: 'RSIA Cempaka Putih Permata',
    address: 'Jl. Jambangan Kebon Agung No. 8, Jambangan, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-041',
    name: 'RSIA Putri Surabaya',
    address: 'Jl. Arief Rahman Hakim No. 130, Keputih, Sukolilo, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
  {
    id: 'sby-042',
    name: 'RSIA Kendangsari',
    address: 'Jl. Raya Kendangsari No. 38, Tenggilis Mejoyo, Surabaya, Jawa Timur, Indonesia',
    city: 'Surabaya',
  },
];
