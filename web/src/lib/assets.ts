// Central asset registry. Change a path here and it updates everywhere.
// Originals supplied in /public root (logo.jfif, amansingh.jfif, siddhant.jfif, ...) were copied
// to .jpg because .jfif is not reliably served with an image content type.
export const ASSETS = {
  logo: { src: "/brand/logo.jpg", width: 200, height: 200, alt: "Dev+ Code logo" },
  team: {
    "aman-singh": { src: "/team/aman-singh.jpg", width: 800, height: 800 },
    "siddhant-dubey": { src: "/team/siddhant-dubey.jpg", width: 400, height: 400 },
    "aman-vishwakarma": { src: "/team/aman-vishwakarma.jpeg", width: 990, height: 1280 },
    "abhishek-prajapati": { src: "/team/abhishek-prajapati.png", width: 800, height: 800 },
  },
} as const;
export type TeamKey = keyof typeof ASSETS.team;
