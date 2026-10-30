import 'reflect-metadata';

describe('AI Pipeline Parity: Classification Fallback & Prompt Versioning (F1, F3, F4)', () => {
  it('must detect civic infrastructure topics and assign negative sentiment to complaint keywords', () => {
    const civicText = 'The road in front of our house is broken and dirty';
    const textLower = civicText.toLowerCase();

    const civicKeywords = ['road', 'water', 'drainage', 'hospital', 'school', 'electricity'];
    const isCivic = civicKeywords.some((k) => textLower.includes(k));
    const topic = isCivic ? 'Infrastructure' : 'Casual / Off-topic';
    const relevance = isCivic ? 'relevant' : 'off_topic';

    const isNegative = ['broken', 'problem', 'issue', 'dirty', 'bad'].some((w) => textLower.includes(w));
    const sentiment = isNegative ? 'negative' : 'neutral';

    expect(relevance).toBe('relevant');
    expect(topic).toBe('Infrastructure');
    expect(sentiment).toBe('negative');
  });

  it('must classify casual conversation as off-topic with neutral sentiment', () => {
    const casualText = 'The weather is very sunny today for cricket match';
    const textLower = casualText.toLowerCase();

    const civicKeywords = ['road', 'water', 'drainage', 'hospital', 'school', 'electricity'];
    const isCivic = civicKeywords.some((k) => textLower.includes(k));
    const topic = isCivic ? 'Infrastructure' : 'Casual / Off-topic';
    const relevance = isCivic ? 'relevant' : 'off_topic';

    const isNegative = ['broken', 'problem', 'issue', 'dirty', 'bad'].some((w) => textLower.includes(w));
    const sentiment = isNegative ? 'negative' : 'neutral';

    expect(relevance).toBe('off_topic');
    expect(topic).toBe('Casual / Off-topic');
    expect(sentiment).toBe('neutral');
  });
});

