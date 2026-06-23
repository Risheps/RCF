import { API_BASE_URL } from '../config';

let isRefreshing = false;
let refreshSubscribers = [];

const subscribeTokenRefresh = (cb) => {
  refreshSubscribers.push(cb);
};

const onRefreshed = (token) => {
  refreshSubscribers.map(cb => cb(token));
  refreshSubscribers = [];
};

export const fetchWithAuth = async (url, options = {}) => {
  // Ensure credentials are sent for cookies
  options.credentials = 'include';
  
  let token = localStorage.getItem('token');
  if (token) {
    options.headers = {
      ...options.headers,
      'Authorization': `Bearer ${token}`
    };
  }

  let res = await fetch(url, options);

  if (res.status === 401) {
    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: localStorage.getItem('refreshToken') })
        });
        
        if (refreshRes.ok) {
          const data = await refreshRes.json();
          localStorage.setItem('token', data.accessToken);
          if (data.refreshToken) {
            localStorage.setItem('refreshToken', data.refreshToken);
          }
          isRefreshing = false;
          onRefreshed(data.accessToken);
        } else {
          // Refresh failed, logout
          localStorage.clear();
          window.location.href = '/';
          return refreshRes;
        }
      } catch (err) {
        localStorage.removeItem('token');
        window.location.href = '/';
      }
    }

    // Wait for refresh to finish, then retry
    return new Promise(resolve => {
      subscribeTokenRefresh(newToken => {
        options.headers['Authorization'] = `Bearer ${newToken}`;
        resolve(fetch(url, options));
      });
    });
  }

  return res;
};
