/**
 * Cloudflare Workers - Vaibgram API Router
 * Handles routing and proxying for the messenger application
 */

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');

    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': origin || '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS, PATCH',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    };

    // Handle preflight requests
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    // Backend API endpoint (replace with your actual backend)
    const backendUrl = 'https://api.yourdomain.com';

    // Socket.IO proxying for real-time communication
    if (url.pathname.startsWith('/socket.io')) {
      try {
        const response = await fetch(`${backendUrl}${url.pathname}${url.search}`, {
          method: request.method,
          headers: {
            ...Object.fromEntries(request.headers),
            'X-Forwarded-For': request.headers.get('cf-connecting-ip'),
            'X-Real-IP': request.headers.get('cf-connecting-ip'),
          },
          body: request.body,
        });

        return new Response(response.body, {
          status: response.status,
          headers: {
            ...corsHeaders,
            ...Object.fromEntries(response.headers),
          },
        });
      } catch (error) {
        return new Response(JSON.stringify({ error: 'Socket connection failed' }), {
          status: 503,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // API routing
    if (url.pathname.startsWith('/api')) {
      try {
        const apiResponse = await fetch(`${backendUrl}${url.pathname}${url.search}`, {
          method: request.method,
          headers: {
            ...Object.fromEntries(request.headers),
            'X-Forwarded-For': request.headers.get('cf-connecting-ip'),
            'X-Real-IP': request.headers.get('cf-connecting-ip'),
            'X-Forwarded-Proto': 'https',
          },
          body: request.body,
        });

        const response = new Response(apiResponse.body, {
          status: apiResponse.status,
          headers: {
            ...corsHeaders,
            ...Object.fromEntries(apiResponse.headers),
            'Cache-Control': 'no-cache, no-store, must-revalidate',
          },
        });

        return response;
      } catch (error) {
        console.error('API error:', error);
        return new Response(JSON.stringify({ error: 'Internal server error' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // Static file caching
    if (url.pathname.startsWith('/static')) {
      const cacheKey = new Request(url, { method: 'GET' });
      let response = await caches.default.match(cacheKey);

      if (!response) {
        response = await fetch(`${backendUrl}${url.pathname}`, {
          method: 'GET',
        });

        // Cache static files for 30 days
        if (response.status === 200) {
          const clonedResponse = response.clone();
          const cacheHeaders = new Headers(clonedResponse.headers);
          cacheHeaders.set('Cache-Control', 'public, max-age=2592000');

          await caches.default.put(cacheKey, new Response(clonedResponse.body, {
            status: clonedResponse.status,
            headers: cacheHeaders,
          }));
        }
      }

      return new Response(response.body, {
        status: response.status,
        headers: { ...corsHeaders, ...Object.fromEntries(response.headers) },
      });
    }

    // Default: proxy to backend
    try {
      const response = await fetch(`${backendUrl}${url.pathname}${url.search}`, {
        method: request.method,
        headers: {
          ...Object.fromEntries(request.headers),
          'X-Forwarded-For': request.headers.get('cf-connecting-ip'),
        },
        body: request.body,
      });

      return new Response(response.body, {
        status: response.status,
        headers: { ...corsHeaders, ...Object.fromEntries(response.headers) },
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: 'Service unavailable' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  },
};
