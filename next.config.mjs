/** @type {import('next').NextConfig} */
const nextConfig = {
  // The site serves its own ready-sized images, so the image resizing address stays closed.
  images: { unoptimized: true },
  // Notice images are sent through a server action. Its default limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
};

export default nextConfig;
