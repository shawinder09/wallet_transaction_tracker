/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@wallet-tracker/types", "@wallet-tracker/config"],
};

module.exports = nextConfig;

