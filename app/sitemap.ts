import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://cr-rolloff-platform.vercel.app";
  const now = new Date();
  const routes = [
    "",
    "/book",
    "/contact",
    "/service-area",
    "/portal-access",
    "/ops/login",
    "/privacy-policy",
    "/terms-of-service",
    "/membership-terms",
    "/cancellation-policy",
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.7,
  }));
}
