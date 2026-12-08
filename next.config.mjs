/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        // El chat embebido debe poder mostrarse dentro de la web de cualquier cliente
        source: '/embed/:path*',
        headers: [{ key: 'Content-Security-Policy', value: 'frame-ancestors *' }],
      },
      {
        source: '/widget.js',
        headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }],
      },
    ];
  },
};

export default nextConfig;
