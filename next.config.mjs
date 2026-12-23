import { fileURLToPath } from "node:url";

const portfolio = process.env.STATIC_EXPORT === "1";

const config = {
  trailingSlash: true,
  devIndicators: false,
  assetPrefix: process.env.NEXT_PUBLIC_BASE_PATH || "",
  webpack(config, { dev, isServer }) {
    if (!dev && !isServer) {
      config.module.rules.push({
        test: /\.ts$/,
        include: fileURLToPath(new URL("./src/lib/", import.meta.url)),
        enforce: "pre",
        loader: fileURLToPath(new URL("./scripts/shaders.cjs", import.meta.url)),
      });
    }
    return config;
  },
  experimental: { cpus: 4 },
  ...(portfolio ? { output: "export", pageExtensions: ["tsx", "jsx"] } : {}),
};
export default config;
