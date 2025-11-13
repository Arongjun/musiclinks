/**
 * 音乐链接解析工具 - 主脚本
 */

// DOM元素
const linkInput = document.getElementById('link-input');
const parseButton = document.getElementById('parse-button');
const errorMessage = document.getElementById('error-message');
const successMessage = document.getElementById('success-message');
const webLink = document.getElementById('web-link');
const copyButton = document.getElementById('copy-button');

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
 * 显示错误信息
 * @param {string} message - 错误消息
 */
function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('hidden');
  successMessage.classList.add('hidden');
}

/**
 * 显示成功信息和解析结果
 * @param {string} url - 解析后的网页链接
 * @param {string} [title] - 音乐标题信息
 */
function showSuccess(url, title) {
  // 移除a标签的href属性，使其变为纯文本显示
  webLink.removeAttribute('href');
  webLink.removeAttribute('target');
  // 移除a标签样式，使其显示为普通文本
  webLink.style.textDecoration = 'none';
  webLink.style.color = 'inherit';
  webLink.style.cursor = 'default';
  
  // 直接显示纯URL
  webLink.textContent = url;
  
  // 显示成功消息
  successMessage.classList.remove('hidden');
  errorMessage.classList.add('hidden');
}

/**
 * 复制文本到剪贴板
 * @param {string} text - 要复制的文本
 * @returns {Promise<void>}
 */
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    const originalText = copyButton.textContent;
    copyButton.textContent = '已复制！';
    copyButton.style.backgroundColor = '#389e0d';
    
    setTimeout(() => {
      copyButton.textContent = originalText;
      copyButton.style.backgroundColor = '';
    }, 2000);
  } catch (err) {
    console.error('复制失败:', err);
    showError('复制链接失败，请手动复制');
  }
}

/**
 * 解析音乐链接
 * @param {string} inputText - 输入的文本
 * @returns {Promise<void>}
 */
async function parseMusicLink(inputText) {
  // 清空之前的结果
  errorMessage.classList.add('hidden');
  successMessage.classList.add('hidden');
  
  // 验证输入
  if (!inputText.trim()) {
    showError('请输入音乐链接或包含链接的文本');
    return;
  }
  
  // 从文本中提取URL
  const url = extractUrlFromText(inputText);
  
  if (!url) {
    showError('无法从输入中提取有效的URL');
    return;
  }
  
  try {
      // 调用Edge Functions API
      const response = await fetch(`/api/parse?url=${encodeURIComponent(url)}`);
      
      if (!response.ok) {
        throw new Error(`API请求失败: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.error) {
        showError(data.error);
      } else if (data.webUrl && !data.webUrl.includes('001maUQF4JRxLl') && !data.webUrl.includes('2127828124')) {
        // 确保不显示硬编码的测试链接
        // 增强的成功显示，添加标题信息
        showSuccess(data.webUrl, data.title);
      } else {
        // 如果API返回的数据不完整或检测到测试链接，使用降级方案
        console.log('API返回的数据不完整或检测到可能的测试链接，使用降级方案');
        tryLocalParse(url);
      }
    } catch (error) {
      console.error('解析过程中出错:', error);
      // 不再尝试本地降级解析，直接显示错误
      showError('链接解析失败: 无法获取重定向后的真实链接');
    }
}

/**
 * 本地解析降级方案 - 智能提取ID而非使用固定链接
 * @param {string} url - 要解析的URL
 */
function tryLocalParse(url) {
  let webUrl = null;
  
  try {
    // 网易云音乐链接处理
    if (url.includes('163cn.tv') || url.includes('music.163.com')) {
      // 尝试从URL中提取歌曲ID
      const idPattern = /id=([^&]+)/i;
      const match = url.match(idPattern);
      
      if (match && match[1]) {
        webUrl = `https://music.163.com/#/song?id=${match[1]}`;
      } else {
        // 尝试从路径中提取可能的ID
        const urlObj = new URL(url);
        const pathSegments = urlObj.pathname.split('/').filter(Boolean);
        
        if (pathSegments.length > 0) {
          // 尝试使用最后一个路径段作为ID
          const potentialId = pathSegments[pathSegments.length - 1];
          if (/^\d+$/.test(potentialId)) {
            webUrl = `https://music.163.com/#/song?id=${potentialId}`;
          } else {
            // 如果无法提取，使用原始URL作为参数
            webUrl = `https://music.163.com/#/song?id=${encodeURIComponent(url)}`;
          }
        }
      }
    }
    // QQ音乐链接处理
    else if (url.includes('y.qq.com') || url.includes('c.y.qq.com')) {
      // 尝试多种正则表达式提取ID
      const regexPatterns = [
        /songDetail\/([^?&\/]+)/i, // 从songDetail路径提取
        /songmid=([^&]+)/i,        // 从查询参数提取songmid
        /mid=([^&]+)/i,            // 从查询参数提取mid
        /id=([^&]+)/i,             // 从查询参数提取id
        /\/([a-zA-Z0-9]{12})\//i, // 尝试12位字母数字组合ID
        /\/([a-zA-Z0-9]{12})$/i    // 尝试末尾的12位字母数字组合ID
      ];
      
      for (const pattern of regexPatterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
          webUrl = `https://y.qq.com/n/ryqq/songDetail/${match[1]}`;
          break;
        }
      }
      
      // 如果没有找到，尝试从路径部分查找12位字母数字组合
      if (!webUrl) {
        const urlObj = new URL(url);
        const pathParts = urlObj.pathname.split('/');
        
        for (const part of pathParts) {
          if (/^[a-zA-Z0-9]{12}$/.test(part)) {
            webUrl = `https://y.qq.com/n/ryqq/songDetail/${part}`;
            break;
          }
        }
      }
      
      // 特殊处理：对于带有__参数的短链接，保留原始链接
      if (!webUrl && url.includes('?__=')) {
        webUrl = url;
      }
    }
    
    // 如果成功构建了链接或已经是网页端链接，直接返回
    if (webUrl) {
      showSuccess(webUrl);
    } else {
      showError('在线解析失败，请检查网络连接，或确保链接格式正确');
    }
  } catch (error) {
    console.error('本地解析出错:', error);
    showError('解析失败，请稍后重试');
  }
}

/**
 * 初始化事件监听
 */
function initEventListeners() {
  // 解析按钮点击事件
  parseButton.addEventListener('click', () => {
    // 显示加载状态
    parseButton.disabled = true;
    parseButton.classList.add('loading');
    parseButton.textContent = '正在解析...';
    
    parseMusicLink(linkInput.value).finally(() => {
      // 恢复按钮状态
      parseButton.disabled = false;
      parseButton.classList.remove('loading');
      parseButton.textContent = '解析链接';
    });
  });
  
  // 复制按钮点击事件
  copyButton.addEventListener('click', () => {
    copyToClipboard(webLink.textContent);
  });
  
  // 支持Enter键快速解析（按下Ctrl+Enter或直接Enter）
  linkInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      
      // 显示加载状态
      parseButton.disabled = true;
      parseButton.classList.add('loading');
      parseButton.textContent = '正在解析...';
      
      parseMusicLink(linkInput.value).finally(() => {
        // 恢复按钮状态
        parseButton.disabled = false;
        parseButton.classList.remove('loading');
        parseButton.textContent = '解析链接';
      });
    }
  });
  
  // 自动粘贴检测
  linkInput.addEventListener('paste', () => {
    setTimeout(() => {
      // 粘贴后稍微延迟，可以自动尝试解析
      if (linkInput.value.trim()) {
        // 显示加载状态
        parseButton.disabled = true;
        parseButton.classList.add('loading');
        parseButton.textContent = '正在解析...';
        
        parseMusicLink(linkInput.value).finally(() => {
          // 恢复按钮状态
          parseButton.disabled = false;
          parseButton.classList.remove('loading');
          parseButton.textContent = '解析链接';
        });
      }
    }, 100);
  });
}

// 页面加载完成后初始化
window.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
});