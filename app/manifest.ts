import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Mawid · Clinic booking",
        short_name: "Mawid",
        description: "Find a trusted doctor in Cairo and book in under a minute.",
        start_url: "/",
        display: "standalone",
        background_color: "#f6f3ec",
        theme_color: "#f6f3ec",
        icons: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
            { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
    };
}
