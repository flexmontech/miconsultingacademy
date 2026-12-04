import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => { throw redirect({ to: "/auth", replace: true }); },
  head: () => ({ meta: [
    { title: "Welcome — MI Academy Sales Intelligence" },
    { name: "description", content: "MI Consulting Academy corporate training sales workspace." },
    { property: "og:title", content: "Welcome — MI Academy Sales Intelligence" },
    { property: "og:description", content: "MI Consulting Academy corporate training sales workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});
