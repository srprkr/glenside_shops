export const AREAS = {
  keswick: {
    label: 'Keswick Village',
    hint: 'by the theatre',
    foot: 'Tudor storefronts around the Keswick Theatre. Shops stay open late on show nights.',
    mapLabel: 'Walking map of Keswick Village: Keswick Avenue east of North Easton Road, with the Keswick Theatre',
  },
  easton: {
    label: 'Easton Road',
    hint: 'by the train',
    foot: "Glenside's downtown, from Waverly Road down to the train. Park once at the station lot and walk.",
    mapLabel: 'Walking map of Easton Road between Waverly Road and Glenside Avenue, ending at Glenside station',
  },
} as const;
export type AreaKey = keyof typeof AREAS;
