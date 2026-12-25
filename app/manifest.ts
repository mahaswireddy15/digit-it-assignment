import type { MetadataRoute } from "next";

// Lets the site be installed on a phone's home screen and open full screen, like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Learning Analytics",
    short_name: "Learning",
    description: "Courses, assessments and topic-wise performance in one place.",
    start_url: "/",
    display: "standalone",
    background_color: "#F2F4F7",
    theme_color: "#1F4FBF",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
