/**
 * Every service owns its images – the UI only ever renders the selected service's list.
 * Files live in  src/assets/images/services/<service>/<file>.jpg  (replace in place, or add a line here).
 */
const img = (src, alt) => ({ src, alt });

export const SERVICES = {
  makeup: {
    label: 'Makeup',
    images: [
      img('/assets/images/services/makeup/makeup01.jpg', 'Soft glam makeup with winged eyeliner and a glossy nude lip'),
      img('/assets/images/services/makeup/makeup02.jpg', 'Close-up of a polished makeup look'),
    ],
  },
  hairstyling: {
    label: 'Hair Styling',
    images: [
      img('/assets/images/services/hairstyling/hairstyling01.jpg', 'Long glossy waves styled by Bella stylists'),
      img('/assets/images/services/hairstyling/hairstyling02.jpg', 'Sleek high ponytail hair styling'),
      img('/assets/images/services/hairstyling/hairstyling03.jpg', 'Soft curled hair styling'),
    ],
  },
  chignon: {
    label: 'Chignon',
    images: [
      img('/assets/images/services/shinion/shinion01.jpg', 'Elegant chignon updo with a jewelled hair accessory'),
      img('/assets/images/services/shinion/shinion02.jpg', 'Romantic low chignon updo'),
    ],
  },
  nails: {
    label: 'Nails',
    images: [
      img('/assets/images/services/nails/nail01.jpg', 'Manicured nails in soft nude tones'),
      img('/assets/images/services/nails/nail02.jpg', 'Elegant nail art with delicate rings'),
    ],
  },
  eyelash: {
    label: 'Eyelash',
    images: [
      img('/assets/images/services/eyelash/eyelash.jpg', 'Defined lashes with winged eyeliner'),
      img('/assets/images/services/eyelash/eyelash02.jpg', 'Lash extensions with a warm eye makeup look'),
    ],
  },
  haircut: {
    label: 'Haircut',
    images: [
      img('/assets/images/services/haircut/haircut01.jpg', 'Textured, wavy bob haircut with caramel highlights'),
      img('/assets/images/services/haircut/haircut02.jpg', 'Wavy bob haircut, three-quarter view'),
      img('/assets/images/services/haircut/haircut03.jpg', 'Short layered bob haircut'),
    ],
  },
};

export const HOME_ORDER = ['makeup', 'hairstyling', 'nails', 'eyelash', 'haircut'];
export const BOOKING_ORDER = ['haircut', 'hairstyling', 'chignon', 'nails', 'eyelash', 'makeup'];
export const GALLERY_ORDER = ['haircut', 'makeup', 'chignon', 'hairstyling', 'nails', 'eyelash'];
