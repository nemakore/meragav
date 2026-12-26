export const DEFAULT_VILLAGE_CONFIG = {
  villageName: 'MeraGav',
  gramPanchayat: 'Gram Panchayat',
  block: '',
  district: '',
  state: '',
  sarpanchName: '',
  ashaWorkerName: '',
  rationDealerName: '',
  language: 'en',
};

// Clean empty defaults — no mock villagers or houses
export function getInitialHouses() {
  return [];
}

export function getInitialMembers() {
  return [];
}
