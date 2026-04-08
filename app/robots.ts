import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://cr-rolloff-platform.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/book", "/contact", "/service-area", "/portal-access"],
        disallow: ["/ops", "/admin", "/driver", "/security"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
