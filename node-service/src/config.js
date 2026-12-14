export const config = {
    port: Number(process.env.PORT || 3001),
    jwtSecret: process.env.JWT_SECRET
        || 'mySuperSecretKeyForJwtTokenGenerationMustBeLongEnough123456',
    internalSecret: process.env.INTERNAL_SECRET || 'super-internal-secret-change-me',
    cookieName: 'accessToken',
};