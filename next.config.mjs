/** @type {import('next').NextConfig} */
const nextConfig = {
  // Notice images are sent through a server action. Its default limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
};

export default nextConfig;
