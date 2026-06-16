export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).end();

  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'No text' });

  try {
    const response = await fetch('https://speller.cs.pusan.ac.kr/results', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'User-Agent': 'Mozilla/5.0',
        'Referer': 'https://speller.cs.pusan.ac.kr/',
      },
      body: new URLSearchParams({ text1: text }),
    });

    const html = await response.text();

    // 오류 파싱
    const errors = [];
    const regex = /data-error-input="([^"]*)"[^>]*data-error-output="([^"]*)"[^>]*data-error-type="([^"]*)"[^>]*data-error-help="([^"]*)"/g;
    const tagMap = { '1':'띄어쓰기', '2':'맞춤법', '3':'표준어', '4':'부호', '5':'외래어', '6':'순화어' };
    let match;
    let id = 1;
    const seen = new Set();

    while ((match = regex.exec(html)) !== null) {
      const before = match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      const after  = match[2].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      const key = `${before}::${after}`;
      if (seen.has(key) || before === after) continue;
      seen.add(key);

      errors.push({
        id: id++,
        before,
        after,
        tag: tagMap[match[3]] || '기타',
        reason: match[4].replace(/&quot;/g, '"').replace(/&amp;/g, '&') || '교정 필요',
        rule: tagMap[match[3]] || '기타',
        overCorrection: false,
      });
    }

    // 교정 텍스트 생성
    let correctedText = text;
    errors.forEach(e => {
      correctedText = correctedText.split(e.before).join(e.after);
    });

    return res.status(200).json({ issues: errors, correctedText });
  } catch (e) {
    return res.status(500).json({ error: e.message, issues: [], correctedText: text });
  }
}
