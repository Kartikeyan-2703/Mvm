export interface VehicleSpec {
  icon: string;
  title: string;
  description: string;
}

export interface VehiclePhoto {
  src: string;
  alt: string;
}

export interface Vehicle {
  id: string;
  title: string;
  type: 'Food Truck' | 'Food Cart' | 'Food Trailer';
  city: 'Chennai' | 'Coimbatore' | 'Madurai' | 'Trichy';
  locationDetail: string;
  daily: number;
  weekly: number;
  monthly: number;
  deposit: number;
  image: string;
  highlights: string;
  status: string;
  generator: boolean;
  water: boolean;
  electrical: boolean;
  chiller: boolean;
  eventReady: boolean;
  durations: Array<'Daily' | 'Weekly' | 'Monthly' | 'Event'>;
  addedOrder: number;
  overview: string;
  dimensions: string;
  condition: string;
  suitableBusiness: string;
  availableFrom: string;
  preferredDurations: string[];
  specs: VehicleSpec[];
  gallery: VehiclePhoto[];
}

export const VEHICLES: Vehicle[] = [
  {
    id: 'urban-pro',
    title: 'Urban Pro Food Truck',
    type: 'Food Truck',
    city: 'Chennai',
    locationDetail: 'Adyar, Chennai, Tamil Nadu · Verified Owner',
    daily: 2500,
    weekly: 15000,
    monthly: 54000,
    deposit: 15000,
    image: '/images/truck_urban_pro.jpg',
    highlights: '4-burner range, 300L chiller, 5kVA generator, exhaust hood',
    status: 'Available',
    generator: true,
    water: true,
    electrical: true,
    chiller: true,
    eventReady: true,
    durations: ['Daily', 'Weekly', 'Monthly', 'Event'],
    addedOrder: 5,
    overview:
      'Purpose-built 14ft commercial food truck designed for high-volume street service, IT park pop-ups, and weekend festivals in Chennai. Features a full stainless-steel kitchen, dual-side ventilation, and a reliable 5kVA silent diesel generator.',
    dimensions: '14 ft × 7 ft × 7.5 ft',
    condition: 'Excellent (2024 Build)',
    suitableBusiness: 'Burgers, Tacos, Biryani, Café',
    availableFrom: 'Immediate (Dec 2026 onwards)',
    preferredDurations: ['Daily', 'Weekly', 'Monthly', 'Events'],
    specs: [
      {
        icon: 'skillet',
        title: 'Cooking Equipment',
        description: '4-burner commercial LPG range + 24" flat-top griddle',
      },
      {
        icon: 'kitchen',
        title: 'Refrigerator',
        description: '300L under-counter stainless steel chiller',
      },
      {
        icon: 'inventory_2',
        title: 'Storage',
        description: 'Overhead dry-goods cabinets + lockable under-prep drawers',
      },
      {
        icon: 'bolt',
        title: 'Electrical Connections',
        description: '16A & 6A commercial sockets, MCB distribution board',
      },
      {
        icon: 'water_drop',
        title: 'Water Supply',
        description: '150L freshwater tank + 100L greywater tank with dual sink',
      },
      {
        icon: 'power',
        title: 'Generator',
        description: '5kVA silent diesel generator onboard (fuel extra)',
      },
      {
        icon: 'air',
        title: 'Exhaust System',
        description: 'Commercial baffle-filter hood with high-CFM blower',
      },
      {
        icon: 'local_fire_department',
        title: 'Other Facilities',
        description: 'Fire extinguisher, hydraulic serving flap, LED strip lighting',
      },
    ],
    gallery: [
      { src: '/images/truck_urban_pro.jpg', alt: 'Urban Pro Food Truck exterior view' },
      { src: '/images/truck_interior_kitchen.jpg', alt: 'Commercial stainless steel kitchen interior' },
      { src: '/images/hero_food_truck.jpg', alt: 'Serving window and awning setup' },
      { src: '/images/owner_food_truck.jpg', alt: 'Owner handover and service counter' },
      { src: '/images/event_festival.jpg', alt: 'Evening festival service setup' },
    ],
  },
  {
    id: 'compact-cart',
    title: 'Compact Street Food Cart',
    type: 'Food Cart',
    city: 'Coimbatore',
    locationDetail: 'RS Puram, Coimbatore, Tamil Nadu · Verified Owner',
    daily: 800,
    weekly: 4800,
    monthly: 17500,
    deposit: 5000,
    image: '/images/cart_street_food.jpg',
    highlights: 'Stainless prep deck, twin LPG stove, LED canopy, storage bin',
    status: 'Available',
    generator: false,
    water: true,
    electrical: true,
    chiller: false,
    eventReady: true,
    durations: ['Daily', 'Weekly', 'Monthly', 'Event'],
    addedOrder: 4,
    overview:
      'Agile, low-footprint stainless steel street food cart built for high-footfall markets, evening street corners, and campus pop-ups in Coimbatore.',
    dimensions: '6 ft × 4 ft × 7 ft',
    condition: 'Excellent (2024 Build)',
    suitableBusiness: 'Chaat, Rolls, Momos, Fast Snacks',
    availableFrom: 'Immediate (Dec 2026 onwards)',
    preferredDurations: ['Daily', 'Weekly', 'Monthly', 'Events'],
    specs: [
      { icon: 'skillet', title: 'Cooking Equipment', description: 'Twin commercial LPG burner with wind guard' },
      { icon: 'kitchen', title: 'Cooling', description: 'Insulated ice-box prep compartment' },
      { icon: 'inventory_2', title: 'Storage', description: 'Lockable under-counter dry storage' },
      { icon: 'bolt', title: 'Electrical Connections', description: 'LED canopy lighting + 6A auxiliary point' },
      { icon: 'water_drop', title: 'Water Supply', description: '40L freshwater tank with handwash sink' },
      { icon: 'local_fire_department', title: 'Other Facilities', description: 'Fire blanket, foldable side serving shelf' },
    ],
    gallery: [
      { src: '/images/cart_street_food.jpg', alt: 'Compact Street Food Cart exterior view' },
      { src: '/images/truck_interior_kitchen.jpg', alt: 'Prep counter and storage setup' },
      { src: '/images/hero_food_truck.jpg', alt: 'Evening service setup' },
      { src: '/images/owner_food_truck.jpg', alt: 'Owner handover and service counter' },
      { src: '/images/event_festival.jpg', alt: 'Festival market setup' },
    ],
  },
  {
    id: 'mobile-trailer',
    title: 'Premium Mobile Kitchen Trailer',
    type: 'Food Trailer',
    city: 'Chennai',
    locationDetail: 'OMR, Chennai, Tamil Nadu · Verified Owner',
    daily: 3500,
    weekly: 21000,
    monthly: 78000,
    deposit: 20000,
    image: '/images/trailer_mobile_kitchen.jpg',
    highlights: 'Dual-window 16ft trailer, 7.5kVA DG, deep freezer, 200L tank',
    status: 'Event Ready',
    generator: true,
    water: true,
    electrical: true,
    chiller: true,
    eventReady: true,
    durations: ['Daily', 'Weekly', 'Monthly', 'Event'],
    addedOrder: 6,
    overview:
      'High-capacity dual-window 16ft commercial kitchen trailer engineered for large festivals, corporate IT parks, and multi-chef service operations.',
    dimensions: '16 ft × 7.5 ft × 8 ft',
    condition: 'Brand New (2025 Build)',
    suitableBusiness: 'Multi-Cuisine, Biryani, Fried Chicken, Catering',
    availableFrom: 'Immediate (Dec 2026 onwards)',
    preferredDurations: ['Daily', 'Weekly', 'Monthly', 'Events'],
    specs: [
      { icon: 'skillet', title: 'Cooking Equipment', description: '4-burner range, twin deep fryer, salamander grill' },
      { icon: 'kitchen', title: 'Refrigerator', description: '400L deep freezer + 250L prep chiller' },
      { icon: 'inventory_2', title: 'Storage', description: 'Full-length overhead stainless racks' },
      { icon: 'bolt', title: 'Electrical Connections', description: '3-phase commercial input + 16A/6A sockets' },
      { icon: 'water_drop', title: 'Water Supply', description: '200L freshwater + 150L greywater with dual sink' },
      { icon: 'power', title: 'Generator', description: '7.5kVA silent diesel generator onboard' },
      { icon: 'air', title: 'Exhaust System', description: 'Dual-motor commercial exhaust canopy' },
      { icon: 'local_fire_department', title: 'Other Facilities', description: 'Dual hydraulic serving hatches, POS shelf' },
    ],
    gallery: [
      { src: '/images/trailer_mobile_kitchen.jpg', alt: 'Premium Mobile Kitchen Trailer exterior view' },
      { src: '/images/truck_interior_kitchen.jpg', alt: 'Stainless steel commercial kitchen interior' },
      { src: '/images/event_festival.jpg', alt: 'Festival event deployment' },
      { src: '/images/owner_food_truck.jpg', alt: 'Owner inspection and handover' },
      { src: '/images/hero_food_truck.jpg', alt: 'Serving window detail' },
    ],
  },
  {
    id: 'coffee-cart',
    title: 'Coffee & Beverage Cart',
    type: 'Food Cart',
    city: 'Madurai',
    locationDetail: 'KK Nagar, Madurai, Tamil Nadu · Verified Owner',
    daily: 1200,
    weekly: 7000,
    monthly: 26000,
    deposit: 7500,
    image: '/images/cart_coffee_beverage.jpg',
    highlights: '2kW power setup, mini chiller, filtered water pump, display shelf',
    status: 'Available',
    generator: false,
    water: true,
    electrical: true,
    chiller: true,
    eventReady: true,
    durations: ['Daily', 'Weekly', 'Event'],
    addedOrder: 3,
    overview:
      'Boutique specialty coffee, tea, and cold beverage cart designed for weddings, corporate lobbies, and weekend exhibitions.',
    dimensions: '7 ft × 4.5 ft × 7 ft',
    condition: 'Excellent (2024 Build)',
    suitableBusiness: 'Specialty Coffee, Bubble Tea, Shakes, Desserts',
    availableFrom: 'Immediate (Dec 2026 onwards)',
    preferredDurations: ['Daily', 'Weekly', 'Events'],
    specs: [
      { icon: 'kitchen', title: 'Refrigerator', description: '150L glass-door beverage chiller' },
      { icon: 'bolt', title: 'Electrical Connections', description: '2kW power distribution with 16A espresso socket' },
      { icon: 'water_drop', title: 'Water Supply', description: 'RO-filtered pressurized pump + rinse sink' },
      { icon: 'inventory_2', title: 'Storage', description: 'Syrup rack, cup dispenser, pastry display shelf' },
    ],
    gallery: [
      { src: '/images/cart_coffee_beverage.jpg', alt: 'Coffee & Beverage Cart exterior view' },
      { src: '/images/truck_interior_kitchen.jpg', alt: 'Barista prep counter' },
      { src: '/images/event_festival.jpg', alt: 'Outdoor event setup' },
      { src: '/images/owner_food_truck.jpg', alt: 'Owner handover' },
      { src: '/images/cart_street_food.jpg', alt: 'Serving canopy setup' },
    ],
  },
  {
    id: 'adyar-bistro-truck',
    title: 'Bistro Cruiser Food Truck',
    type: 'Food Truck',
    city: 'Chennai',
    locationDetail: 'Velachery, Chennai, Tamil Nadu · Verified Owner',
    daily: 2900,
    weekly: 17500,
    monthly: 64000,
    deposit: 18000,
    image: '/images/hero_food_truck.jpg',
    highlights: 'Flat-top griddle, fryer, under-counter freezer, 6kVA silent DG',
    status: 'Available',
    generator: true,
    water: true,
    electrical: true,
    chiller: true,
    eventReady: true,
    durations: ['Weekly', 'Monthly', 'Event'],
    addedOrder: 2,
    overview:
      'Custom matte forest-green bistro truck with a wide hydraulic awning, flat-top griddle, and full cold-chain storage for multi-day activations.',
    dimensions: '15 ft × 7 ft × 7.5 ft',
    condition: 'Excellent (2024 Build)',
    suitableBusiness: 'Gourmet Burgers, Wraps, Asian Bowls, Café',
    availableFrom: 'Immediate (Dec 2026 onwards)',
    preferredDurations: ['Weekly', 'Monthly', 'Events'],
    specs: [
      { icon: 'skillet', title: 'Cooking Equipment', description: '36" flat-top griddle + twin basket fryer' },
      { icon: 'kitchen', title: 'Refrigerator', description: 'Under-counter freezer + 200L prep fridge' },
      { icon: 'power', title: 'Generator', description: '6kVA silent diesel generator onboard' },
      { icon: 'water_drop', title: 'Water Supply', description: '150L freshwater + 120L greywater tanks' },
      { icon: 'bolt', title: 'Electrical Connections', description: '16A/6A sockets with surge protection' },
      { icon: 'air', title: 'Exhaust System', description: 'Full-width stainless baffle hood' },
    ],
    gallery: [
      { src: '/images/hero_food_truck.jpg', alt: 'Bistro Cruiser Food Truck exterior' },
      { src: '/images/truck_interior_kitchen.jpg', alt: 'Bistro Cruiser kitchen interior' },
      { src: '/images/truck_urban_pro.jpg', alt: 'Side serving hatch' },
      { src: '/images/owner_food_truck.jpg', alt: 'Owner handover' },
      { src: '/images/event_festival.jpg', alt: 'Evening service setup' },
    ],
  },
  {
    id: 'trichy-express-trailer',
    title: 'Express Catering Trailer 12ft',
    type: 'Food Trailer',
    city: 'Trichy',
    locationDetail: 'Thillai Nagar, Trichy, Tamil Nadu · Verified Owner',
    daily: 2100,
    weekly: 12500,
    monthly: 45000,
    deposit: 12000,
    image: '/images/trailer_mobile_kitchen.jpg',
    highlights: '3-burner commercial range, 150L water tank, serving counter',
    status: 'Available',
    generator: false,
    water: true,
    electrical: true,
    chiller: false,
    eventReady: true,
    durations: ['Daily', 'Weekly', 'Monthly'],
    addedOrder: 1,
    overview:
      'Compact 12ft towable catering trailer built for regional college fests, highway pop-ups, and catering extensions in Trichy and central Tamil Nadu.',
    dimensions: '12 ft × 6.5 ft × 7.5 ft',
    condition: 'Good (2023 Build)',
    suitableBusiness: 'South Indian Tiffin, Biryani, Catering',
    availableFrom: 'Immediate (Dec 2026 onwards)',
    preferredDurations: ['Daily', 'Weekly', 'Monthly'],
    specs: [
      { icon: 'skillet', title: 'Cooking Equipment', description: '3-burner high-pressure commercial LPG range' },
      { icon: 'water_drop', title: 'Water Supply', description: '150L freshwater tank + stainless wash basin' },
      { icon: 'bolt', title: 'Electrical Connections', description: '16A plug-in shore power + LED service lights' },
      { icon: 'inventory_2', title: 'Storage', description: 'Wide stainless serving counter & under-shelves' },
    ],
    gallery: [
      { src: '/images/trailer_mobile_kitchen.jpg', alt: 'Express Catering Trailer 12ft exterior' },
      { src: '/images/truck_interior_kitchen.jpg', alt: 'Commercial kitchen interior' },
      { src: '/images/hero_food_truck.jpg', alt: 'Serving hatch setup' },
      { src: '/images/owner_food_truck.jpg', alt: 'Owner inspection' },
      { src: '/images/event_festival.jpg', alt: 'Event setup' },
    ],
  },
];

export interface AdminVehicleRow {
  id: number;
  name: string;
  city: string;
  daily: number;
  status: 'Approved' | 'Pending';
  featured: boolean;
}

export const INITIAL_ADMIN_VEHICLES: AdminVehicleRow[] = [
  { id: 1, name: 'Urban Pro Food Truck', city: 'Chennai', daily: 2500, status: 'Approved', featured: true },
  { id: 2, name: 'Compact Street Food Cart', city: 'Coimbatore', daily: 800, status: 'Approved', featured: true },
  { id: 3, name: 'Premium Mobile Kitchen Trailer', city: 'Chennai', daily: 3500, status: 'Approved', featured: true },
  { id: 4, name: 'Bistro Cruiser Food Truck', city: 'Chennai', daily: 2900, status: 'Pending', featured: false },
];

export const MONTHLY_VOLUME = [
  { month: 'Jul', height: '45%', highlight: 'primary-container' },
  { month: 'Aug', height: '58%', highlight: 'primary-container' },
  { month: 'Sep', height: '66%', highlight: 'primary-container' },
  { month: 'Oct', height: '75%', highlight: 'primary-container' },
  { month: 'Nov', height: '88%', highlight: 'primary' },
  { month: 'Dec', height: '100%', highlight: 'accent' },
] as const;
