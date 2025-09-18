// Simple Express backend to proxy NewsAPI requests securely
import express from 'express';
import axios from 'axios';
import cors from 'cors';
import 'dotenv/config';

const app = express();
// eslint-disable-next-line no-undef
const PORT = process.env.PORT || 5000;

// Enable CORS for the deployed frontend on Hostinger
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174', 'https://truescope.sdaoems.shop'],
  credentials: true
}));

// NewsAPI endpoint
app.get('/api/news', async (req, res) => {
  const { country, category, q } = req.query;
  // eslint-disable-next-line no-undef
  const NEWS_API_KEY = process.env.NEWS_API_KEY;
  
  if (!NEWS_API_KEY) {
    return res.status(500).json({ error: 'API key not set on server.' });
  }
  
  try {
    const url = 'https://newsapi.org/v2/top-headlines';
    const params = {
      apiKey: NEWS_API_KEY,
      pageSize: 20
    };
    
    // NewsAPI requires at least one of: country, category, sources, or q
    if (country) {
      // Handle country codes that NewsAPI might not support
      if (country === 'ph') {
        // Philippines news - use broader search terms for better coverage
        params.q = 'Philippines OR Manila OR Filipino OR Duterte OR Marcos OR Cebu OR Davao OR Philippine OR Asia';
        params.language = 'en';
        params.sortBy = 'relevancy'; // Get most relevant articles
      } else {
        params.country = country;
      }
    } else if (category) {
      params.category = category;
    } else if (q) {
      params.q = q;
    } else {
      // Default to US news if no parameters provided
      params.country = 'us';
    }
    
    console.log('Fetching from NewsAPI with params:', {
      ...params,
      apiKey: '***hidden***' // Don't log the actual API key for security
    });
    
    const response = await axios.get(url, { params });
    console.log(`NewsAPI response: ${response.data.totalResults} articles found, status: ${response.data.status}`);
    res.json(response.data);
  } catch (err) {
    console.error('NewsAPI error:', err.response?.data || err.message);
    res.status(500).json({ 
      error: 'Failed to fetch news', 
      details: err.response?.data || err.message 
    });
  }
});

// Global trending news endpoint
app.get('/api/news/trending', async (req, res) => {
  // eslint-disable-next-line no-undef
  const NEWS_API_KEY = process.env.NEWS_API_KEY;
  
  if (!NEWS_API_KEY) {
    return res.status(500).json({ error: 'API key not set on server.' });
  }
  
  try {
    const url = 'https://newsapi.org/v2/top-headlines';
    const params = {
      apiKey: NEWS_API_KEY,
      country: 'us',
      pageSize: 5
    };
    
    const response = await axios.get(url, { params });
    res.json(response.data);
  } catch (err) {
    console.error('NewsAPI trending error:', err.response?.data || err.message);
    res.status(500).json({ 
      error: 'Failed to fetch trending news', 
      details: err.response?.data || err.message 
    });
  }
});

// RSS proxy endpoint to handle CORS issues
app.get('/api/rss-proxy', async (req, res) => {
  const { url } = req.query;
  
  if (!url) {
    return res.status(400).json({ error: 'URL parameter is required' });
  }
  
  try {
    console.log(`Fetching RSS from: ${url}`);
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      },
      timeout: 10000
    });
    
    res.set('Content-Type', 'application/xml');
    res.send(response.data);
  } catch (err) {
    console.error('RSS proxy error:', err.message);
    res.status(500).json({ 
      error: 'Failed to fetch RSS feed', 
      details: err.message 
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
