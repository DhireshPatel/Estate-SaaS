export const PURPOSES = { sale: 'For Sale', rent: 'For Rent', lease: 'For Lease' };
export const CATEGORIES = { residential: 'Residential', commercial: 'Commercial' };
export const PROPERTY_TYPES = {
  house: 'House', flat: 'Flat', apartment: 'Apartment', villa: 'Villa', plot: 'Plot',
  shop: 'Shop', office: 'Office', warehouse: 'Warehouse', other: 'Other',
};
export const FURNISHING = {
  furnished: 'Furnished', 'semi-furnished': 'Semi-Furnished', unfurnished: 'Unfurnished',
};
export const AREA_UNITS = { sqft: 'sq ft', sqyd: 'sq yd', sqm: 'sq m' };
export const PRICE_PERIODS = { total: 'Total', month: 'Per month', year: 'Per year' };
export const AMENITIES = [
  'Parking', 'Lift', 'Security', 'Garden', 'Balcony', 'Water supply',
  'Power backup', 'Swimming pool', 'Gym', 'Clubhouse', 'Road access',
];
export const ENQUIRY_STATUS = { new: 'New', contacted: 'Contacted', resolved: 'Resolved' };

// Which specification fields apply to each property type.
const HOME = ['bedrooms', 'bathrooms', 'balconies', 'built_up_area', 'carpet_area',
  'furnishing', 'parking', 'property_age', 'total_floors'];
const COMMERCIAL = ['bathrooms', 'built_up_area', 'carpet_area', 'furnishing', 'parking',
  'floor_number', 'total_floors', 'property_age'];

export const TYPE_FIELDS = {
  house: [...HOME, 'plot_area'],
  villa: [...HOME, 'plot_area'],
  flat: [...HOME, 'floor_number'],
  apartment: [...HOME, 'floor_number'],
  plot: ['plot_area'],
  shop: COMMERCIAL,
  office: COMMERCIAL,
  warehouse: ['bathrooms', 'built_up_area', 'plot_area', 'parking', 'total_floors', 'property_age'],
  other: [...HOME, 'plot_area', 'floor_number'],
};
export const SPEC_FIELDS = ['bedrooms', 'bathrooms', 'balconies', 'built_up_area', 'carpet_area',
  'plot_area', 'furnishing', 'parking', 'floor_number', 'total_floors', 'property_age'];

export const PHOTO_BUCKET = 'property-images';
export const ASSET_BUCKET = 'dealer-assets';
export const MAX_PHOTOS = 30;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_SOURCE_BYTES = 15 * 1024 * 1024; // before compression
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // bucket limit
