import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/courses", "/courses/*", "/workshops", "/memberships", "/consultations", "/verify-certificate/*"],
      disallow: ["/app/*", "/admin/*", "/instructor/*", "/api/*", "/checkout/*", "/auth/*"],
    },
    sitemap: "https://nextgentestingacademy.com/sitemap.xml",
  };
}
