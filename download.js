const axios = require('axios');
const cheerio = require('cheerio');

module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  // Pre-flight check
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Handle request query
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ status: false, error: 'Url is required' });
  }

  if (!url.includes('instagram.com')) {
    return res.status(400).json({ status: false, error: 'Enter Valid Instagram URL' });
  }

  try {
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 15; 23124RA7EO Build/AQ3A.240829.003) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.7444.174 Mobile Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Referer': 'https://dirpy.com/'
    };

    // Create target dirpy link
    let dirpyUrl = url;
    if (!url.includes('dirpy.com')) {
      dirpyUrl = `https://dirpy.com/studio?url=${encodeURIComponent(url)}`;
    }

    // Fetch the parsed audio/video page
    const response = await axios.get(dirpyUrl, {
      headers: headers,
      timeout: 15000
    });

    const html = response.data;
    const $ = cheerio.load(html);

    // Parse Video Title
    const titleTag = $('h2.panel-title');
    let title = titleTag.length ? titleTag.text().trim() : 'Instagram Video';
    title = title.replace(/ig Video Download/gi, '').trim();

    // Parse Video URL
    let videoUrl = null;

    // Primary selection
    const mediaSource = $('source#media-source');
    if (mediaSource.length && mediaSource.attr('src')) {
      videoUrl = mediaSource.attr('src');
    }

    // Alternative selection 1
    if (!videoUrl) {
      const videoTag = $('video');
      if (videoTag.length && videoTag.attr('src')) {
        videoUrl = videoTag.attr('src');
      }
    }

    // Alternative selection 2
    if (!videoUrl) {
      const metaVideo = $('meta[property="og:video"]');
      if (metaVideo.length && metaVideo.attr('content')) {
        videoUrl = metaVideo.attr('content');
      }
    }

    if (!videoUrl) {
      return res.status(500).json({ status: false, error: 'Video link Not Found.' });
    }

    return res.status(200).json({
      status: true,
      result: {
        title: title,
        videoUrl: videoUrl
      }
    });

  } catch (error) {
    console.error('Extraction Error:', error.message);
    let errorMsg = error.message;
    if (error.response && error.response.data) {
      errorMsg = typeof error.response.data === 'string' ? error.response.data : JSON.stringify(error.response.data);
    }
    return res.status(500).json({ status: false, error: errorMsg });
  }
};
