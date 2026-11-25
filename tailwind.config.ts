import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#090611", panel: "#171023", violet: "#7b35e8", gold: "#f6c65b" } } },
  plugins: []
};
export default config;
