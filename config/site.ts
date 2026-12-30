export const siteConfig = {
  name: "Hard Enduro World",
  url:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV === "production"
      ? "https://hard-enduro-world.vercel.app"
      : "http://localhost:3000"),
  description: "The definitive Hard Enduro World Championship data platform.",
};
