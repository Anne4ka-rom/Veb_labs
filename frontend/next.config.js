const nextConfig = {
    output: 'standalone',
    eslint: { ignoreDuringBuilds: true },
    typescript: { ignoreBuildErrors: true },
    async rewrites() {
        const api = process.env.INTERNAL_API_URL ?? 'http://localhost:8080/student-backend/api';
        const rt = process.env.NODE_SERVICE_URL ?? 'http://localhost:3001';
        return [
            { source: '/student-backend/api/:path*', destination: `${api}/:path*` },
            { source: '/rt/:path*', destination: `${rt}/:path*` },
        ];
    }
};

export default nextConfig;