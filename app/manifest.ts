import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "صُحبة",
    short_name: "صُحبة",
    description: "روابط مجتمع صُحبة وتذكير المجالس",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf7ee",
    theme_color: "#3f5424",
    lang: "ar",
    dir: "rtl",
    icons: [
      {
        src: "/icon.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
