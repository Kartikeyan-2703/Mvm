export function submission() {
  return {
    owner: {
      full_name: 'Test Owner', owner_type: 'individual', mobile: '+919000000001',
      whatsapp: '+919000000001', email: 'owner@example.test', contact_preference: 'phone',
      address: 'Private Road', city: 'Chennai', state: 'Tamil Nadu', pin: '600001',
    },
    vehicle: {
      title: 'Test truck', category: 'truck', summary: 'Test summary', description: 'Test description',
      condition: 'good', ownership: 'self', registration_applicable: true, registration_number: 'PRIVATE_RC',
      operational: true, length: 12, width: 6, height: 7, dimension_unit: 'ft',
      equipment: ['sink','serving_window'], serving_windows: 2, exclusions: false,
      electrical: true, power_sources: ['generator'], generator_kva: 2.5, fresh_tank: true,
      fresh_litres: 80, waste_tank: false, external_water: true, deposit_paise: 100000,
      min_duration: 1, min_unit: 'days', negotiable: false, delivery_charge: 'unavailable',
      taxes: 'unconfirmed', city: 'Chennai', pickup_address: 'Private location', pin: '600001',
      availability: 'now', preferred_periods: ['daily','event'], event_use: true, business_use: true,
      delivery: false, pickup: true, inspection: false, defects: 'None',
    },
    rates: { daily: 123456, event: 'quote' },
    consents: { terms: true, privacy: true, accuracy_authority: true, contact: true },
    photos: Array.from({length: 3}, (_,i) => ({ name: i+'.jpg', type: 'image/jpeg', size: 1024, cover: i===0 })),
    documents: [],
  };
}
