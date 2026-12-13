/** Nigerian cities, markets and campuses used for suggestions in the errand form. */
export const CITIES = [
  'Benin City', 'Lagos', 'Abuja', 'Port Harcourt', 'Ibadan', 'Enugu', 'Kano', 'Owerri',
  'Warri', 'Uyo', 'Jos', 'Kaduna', 'Calabar', 'Asaba', 'Abeokuta', 'Akure', 'Ile-Ife', 'Nsukka', 'Zaria', 'Ota',
];

export const MARKETS: Record<string, string[]> = {
  'Benin City': ['New Benin Market', 'Oba Market', 'Uselu Market', 'Santana Market', 'Ekiosa Market'],
  Lagos: ['Balogun Market', 'Mile 12 Market', 'Oyingbo Market', 'Computer Village, Ikeja', 'Tejuosho Market'],
  Abuja: ['Wuse Market', 'Garki Model Market', 'Utako Market', 'Nyanya Market'],
  'Port Harcourt': ['Mile 1 Market', 'Oil Mill Market', 'Rumuokoro Market', 'Creek Road Market'],
  Ibadan: ['Bodija Market', 'Dugbe Market', 'Oje Market'],
  Enugu: ['Ogbete Main Market', 'New Market', 'Kenyatta Market'],
  Kano: ['Kantin Kwari Market', 'Sabon Gari Market', 'Kurmi Market'],
  Owerri: ['Relief Market', 'Eke Ukwu Owerri'],
  Warri: ['Igbudu Market', 'Effurun Market'],
  Uyo: ['Akpan Andem Market', 'Itam Market'],
};

export const CAMPUSES: { name: string; city: string }[] = [
  { name: 'University of Benin (UNIBEN)', city: 'Benin City' },
  { name: 'University of Lagos (UNILAG)', city: 'Lagos' },
  { name: 'University of Ibadan (UI)', city: 'Ibadan' },
  { name: 'Obafemi Awolowo University (OAU)', city: 'Ile-Ife' },
  { name: 'University of Nigeria, Nsukka (UNN)', city: 'Nsukka' },
  { name: 'Ahmadu Bello University (ABU)', city: 'Zaria' },
  { name: 'University of Port Harcourt (UNIPORT)', city: 'Port Harcourt' },
  { name: 'Covenant University', city: 'Ota' },
  { name: 'Federal University of Technology, Akure (FUTA)', city: 'Akure' },
  { name: 'University of Abuja (UNIABUJA)', city: 'Abuja' },
  { name: 'Ambrose Alli University (AAU)', city: 'Ekpoma' },
  { name: 'University of Uyo (UNIUYO)', city: 'Uyo' },
];
