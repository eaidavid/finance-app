import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Grana",
    short_name: "Grana",
    description: "Controle de gastos, cartão, orçamento e metas para sobrar mais todo mês.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F6F7F5",
    theme_color: "#F6F7F5",
    categories: ["finance"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Long-press on the home-screen icon (Android) jumps straight to these.
    shortcuts: [
      { name: "Gasto rápido", short_name: "Lançar", url: "/?lancar=1", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Quanto posso gastar", short_name: "Início", url: "/" },
      { name: "Extrato", url: "/extrato" },
      { name: "Planejar", url: "/planejar" },
    ],
  };
}
