// Edge Functions - 链接解析API

/**
 * 从输入文本中提取URL
 * @param {string} text - 可能包含URL的文本
 * @returns {string|null} - 提取出的URL或null
 */
function extractUrlFromText(text) {
  try {
    // 尝试直接解码URL编码的文本
    const decodedText = decodeURIComponent(text);
    
    // 增强的URL正则表达式，更好地处理各种URL格式
    const urlRegex = /https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&//=]*)/gi;
    
    // 先在解码后的文本中查找
    let matches = decodedText.match(urlRegex);
    if (matches && matches[0]) {
      return matches[0];
    }
    
    // 如果解码后没找到，再在原始文本中查找
    matches = text.match(urlRegex);
    return matches ? matches[0] : null;
  } catch (e) {
    // 如果解码失败，使用原始文本
    const urlRegex = /https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&//=]*)/gi;
    const matches = text.match(urlRegex);
    return matches ? matches[0] : null;
  }
}

/**
 * 处理HTTP请求 - EdgeOne标准函数处理程序
 * @param {EventContext} context - EdgeOne上下文对象
 * @returns {Response} - 解析结果响应
 */
export async function onRequest(context) {
  // 设置CORS头的函数
  const createResponse = (status, body) => {
    return new Response(
      JSON.stringify(body),
      {
        status,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Accept'
        }
      }
    );
  };
  
  try {
    // 处理OPTIONS请求（预检请求）
    if (context.request.method === 'OPTIONS') {
      return createResponse(200, { status: 'ok' });
    }
    
    // 检查请求方法
    if (context.request.method !== 'GET') {
      return createResponse(405, { error: 'Method Not Allowed' });
    }
    
    // 从URL中获取查询参数
    const requestUrl = new URL(context.request.url);
    const inputUrl = requestUrl.searchParams.get('url');
    
    // 参数验证
    if (!inputUrl) {
      return createResponse(400, { error: '请提供要解析的音乐链接' });
    }
    
    // 从输入文本中提取URL
    const url = extractUrlFromText(inputUrl);
    
    if (!url) {
      return createResponse(400, { error: '无法从输入中提取有效的URL' });
    }
    
    // 增强的链接解析逻辑，动态提取歌曲ID
    let webUrl;
    let title = '';
    
    // 网易云音乐链接处理
    if (url.includes('163cn.tv') || url.includes('music.163.com')) {
      // 对于短链接或重定向链接，尝试获取实际的重定向URL
      let finalUrl = url;
      let songId = null;
      
      try {
        // 使用GET请求获取重定向URL
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时
        
        const response = await fetch(url, {
          method: 'GET',
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'zh-CN,zh;q=0.9',
            'Connection': 'keep-alive',
            'Referer': 'https://music.163.com/',
            'Upgrade-Insecure-Requests': '1'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        // 获取最终重定向后的URL
        if (response.url) {
          finalUrl = response.url;
          console.log('网易云音乐重定向URL:', finalUrl);
          
          // 从重定向后的URL中提取歌曲ID
          // 1. 首先尝试从#部分提取
          if (finalUrl.includes('#')) {
            const hashPart = finalUrl.split('#')[1];
            const idMatch = hashPart.match(/song\?id=(\d+)/);
            if (idMatch && idMatch[1]) {
              songId = idMatch[1];
            }
          }
          
          // 2. 如果#部分没找到，尝试从查询参数中提取
          if (!songId) {
            const urlObj = new URL(finalUrl);
            const idParam = urlObj.searchParams.get('id');
            if (idParam) {
              songId = idParam;
            }
          }
          
          // 3. 如果都没找到，尝试通过正则表达式在整个URL中查找
          if (!songId) {
            const globalMatch = finalUrl.match(/id=(\d+)/);
            if (globalMatch && globalMatch[1]) {
              songId = globalMatch[1];
            }
          }
        }
        
        // 如果从重定向中没提取到ID，尝试从原始URL中提取
        if (!songId) {
          console.log('从重定向URL未找到ID，尝试从原始URL提取:', url);
          const idMatch = url.match(/id=(\d+)/);
          if (idMatch && idMatch[1]) {
            songId = idMatch[1];
          }
        }
        
        // 构建标准格式的网易云音乐链接
        if (songId) {
          console.log('成功提取到歌曲ID:', songId);
          webUrl = `https://music.163.com/#/song?id=${songId}`;
        } else {
          console.log('未找到歌曲ID，使用原始处理方式');
          // 如果确实无法提取ID，才使用原始处理方式
          webUrl = finalUrl;
        }
      } catch (fetchError) {
        console.log('获取网易云音乐重定向失败，错误:', fetchError.message, '使用原始URL:', url);
        
        // 错误情况下也尝试提取ID
        const idMatch = url.match(/id=(\d+)/);
        if (idMatch && idMatch[1]) {
          songId = idMatch[1];
          webUrl = `https://music.163.com/#/song?id=${songId}`;
        } else {
          webUrl = url;
        }
      }
      
      title = `网易云音乐歌曲`;
    }
    // QQ音乐链接处理 - 多种格式统一处理
    else if (url.includes('y.qq.com') || url.includes('c.y.qq.com')) {
      // 对于短链接或重定向链接，尝试获取实际的重定向URL
      let finalUrl = url;
      
      try {
        console.log('开始处理QQ音乐链接:', url);
        
        // 强制通过后台请求获取真实重定向URL
        // 无论是否是短链接，都首先尝试获取重定向后的URL
        try {
          // 配置更真实的浏览器请求头，模拟真实用户浏览
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 8000);
          
          const redirectResponse = await fetch(url, {
            method: 'GET',
            redirect: 'follow',
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
              'Accept-Language': 'zh-CN,zh;q=0.9',
              'Accept-Encoding': 'gzip, deflate, br',
              'Connection': 'keep-alive',
              'Referer': 'https://y.qq.com/',
              'Upgrade-Insecure-Requests': '1',
              'TE': 'trailers',
              'Cache-Control': 'no-cache',
              'Pragma': 'no-cache'
            },
            signal: controller.signal
          });
          
          clearTimeout(timeoutId);
          
          // 确保获取到最终重定向URL
          let redirectedUrl = redirectResponse.url;
          console.log('获取到的URL:', redirectedUrl);
          
          // 直接使用重定向后的URL，无论是否与原始URL相同
          webUrl = redirectedUrl.split('?')[0];
          console.log('处理后的URL（已去除查询参数）:', webUrl);
          
          // 验证是否成功获取到真实URL（不是原始短链接）
          if (webUrl === url.split('?')[0]) {
            console.log('警告：未能获取到不同于原始URL的重定向结果，尝试二次处理');
            // 这里可以添加额外的处理逻辑，但保持简单
          }
        } catch (redirectError) {
          console.log('重定向请求出错:', redirectError.message);
          // 重定向失败时，不返回原始链接，而是抛出明确的错误
          throw new Error('无法获取重定向链接，请检查网络或稍后重试');
        }
        
        // 验证webUrl是否有效
        if (!webUrl) {
          console.log('无法获取有效URL');
          throw new Error('无法解析有效的音乐链接');
        }
        
      } catch (fetchError) {
        console.log('处理QQ音乐链接时发生整体错误:', fetchError.message);
        // 错误情况下抛出明确的错误，不返回原始链接
        throw new Error('链接解析失败: ' + fetchError.message);
      }
      
      title = `QQ音乐歌曲`;
    }
    // 不支持的链接格式
    else {
      return createResponse(400, { error: '不支持的链接格式，请输入网易云音乐或QQ音乐的分享链接' });
    }
    
    // 返回成功响应，包含网页链接和标题信息
    return createResponse(200, { webUrl, title });
  } catch (error) {
    console.error('解析错误:', error);
    return createResponse(500, { error: '解析失败，请稍后重试' });
  }
}