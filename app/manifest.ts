import type { MetadataRoute } from "next";

// Lets phones add TeenCareer to the home screen with the rocket icon.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TeenCareer",
    short_name: "TeenCareer",
    description: "First resume, work rules, and jobs for teens ages 14 to 18.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
