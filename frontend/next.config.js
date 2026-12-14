module.exports = {
    output: 'standalone',
    eslint: { ignoreDuringBuilds: true },
    typescript: { ignoreBuildErrors: true },
    async rewrites() {
        const api = process.env.INTERNAL_API_URL ?? 'http://localhost:8080/student-backend/api';

        return [
            { source: '/student-backend/api/:path*', destination: `${api}/:path*` },
        ];
    }
};
