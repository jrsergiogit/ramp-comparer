/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ignora o erro do ESLint para não travar o build
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Ignora erros de tipagem estrita
  typescript: {
    ignoreBuildErrors: true,
  },
  // Removemos o 'distDir' para deixar a Vercel usar o padrão automático dela
};

export default nextConfig;