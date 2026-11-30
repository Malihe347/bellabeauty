/**
 * Every service owns its images – the UI only ever renders the selected service's list.
 * Files live in  src/assets/images/services/<service>/<nn>.webp  (replace in place, or add a line here).
 */
const img = (service, file, alt) => ({ src: `/assets/images/services/${service}/${file}.webp`, alt });

export const SERVICES = {
  makeup: {
    label: 'Makeup',
    images: [
      img('makeup', '01', 'Soft glam makeup with winged eyeliner and a glossy nude lip'),
      img('makeup', '02', 'Close-up of a polished makeup look'),
    ],
  },
  hairstyling: {
    label: 'Hair Styling',
    images: [
      img('hairstyling', '01', 'Long glossy waves styled by Bella stylists'),
      img('hairstyling', '02', 'Sleek high ponytail hair styling'),
      img('hairstyling', '03', 'Soft curled hair styling'),
    ],
  },
  chignon: {
    label: 'Chignon',
    images: [
      img('chignon', '01', 'Elegant chignon updo with a jewelled hair accessory'),
      img('chignon', '02', 'Romantic low chignon updo'),
    ],
  },
  nails: {
    label: 'Nails',
    images: [
      img('nails', '01', 'Manicured nails in soft nude tones'),
      img('nails', '02', 'Elegant nail art with delicate rings'),
    ],
  },
  eyelash: {
    label: 'Eyelash',
    images: [
      img('eyelash', '01', 'Defined lashes with winged eyeliner'),
      img('eyelash', '02', 'Lash extensions with a warm eye makeup look'),
    ],
  },
  haircut: {
    label: 'Haircut',
    images: [
      img('haircut', '01', 'Textured, wavy bob haircut with caramel highlights'),
      img('haircut', '02', 'Wavy bob haircut, three-quarter view'),
      img('haircut', '03', 'Short layered bob haircut'),
    ],
  },
};

export const HOME_ORDER = ['makeup', 'hairstyling', 'nails', 'eyelash', 'haircut'];
export const BOOKING_ORDER = ['haircut', 'hairstyling', 'chignon', 'nails', 'eyelash', 'makeup'];
export const GALLERY_ORDER = ['haircut', 'makeup', 'chignon', 'hairstyling', 'nails', 'eyelash'];
