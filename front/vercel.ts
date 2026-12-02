const configuredApiUrl = process.env.WEBYUGI_API_URL?.trim();

if (!configuredApiUrl) {
  throw new Error('Configure WEBYUGI_API_URL in the Vercel project settings.');
}

const apiUrl = new URL(configuredApiUrl);

if (apiUrl.protocol !== 'https:' || apiUrl.pathname !== '/' || apiUrl.search || apiUrl.hash) {
  throw new Error('WEBYUGI_API_URL must be the HTTPS origin of the WebYugi backend.');
}

type VercelRewrite = {
  source: string;
  destination: string;
};

const rewrites = [
  {
    source: '/api/:path*',
    destination: `${apiUrl.origin}/:path*`,
  },
  {
    source: '/uploads/:path*',
    destination: `${apiUrl.origin}/uploads/:path*`,
  },
  {
    source: '/(.*)',
    destination: '/index.html',
  },
] satisfies VercelRewrite[];

export const config = {
  framework: 'vite',
  rewrites,
};
