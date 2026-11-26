/**
 * Beginner conversations for the Conversation practice mode.
 *
 * Each dialogue has two speakers, A and B. In practice mode the learner
 * picks a role; the app reads the other role aloud and listens for theirs.
 */

/**
 * @typedef {Object} DialogueLine
 * @property {'A'|'B'} speaker
 * @property {string} hanzi
 * @property {string} pinyin
 * @property {string} english
 */

/**
 * @typedef {Object} Dialogue
 * @property {string} id
 * @property {string} title
 * @property {string} titleZh
 * @property {string} level
 * @property {string} scene     One-line description of the situation.
 * @property {{A:string, B:string}} roles
 * @property {DialogueLine[]} lines
 */

/** @type {Dialogue[]} */
export const DIALOGUES = [
  {
    id: 'greetings',
    title: 'Meeting someone new',
    titleZh: '认识新朋友',
    level: 'HSK 1',
    scene: 'Two students introduce themselves on the first day of class.',
    roles: { A: 'Anna', B: 'Wang Xiaoming' },
    lines: [
      { speaker: 'A', hanzi: '你好！你叫什么名字？', pinyin: 'Nǐ hǎo! Nǐ jiào shénme míngzi?', english: "Hello! What's your name?" },
      { speaker: 'B', hanzi: '你好！我叫王小明。你呢？', pinyin: 'Nǐ hǎo! Wǒ jiào Wáng Xiǎomíng. Nǐ ne?', english: 'Hello! My name is Wang Xiaoming. And you?' },
      { speaker: 'A', hanzi: '我叫安娜。我是美国人。', pinyin: 'Wǒ jiào Ānnà. Wǒ shì Měiguó rén.', english: "My name is Anna. I'm American." },
      { speaker: 'B', hanzi: '很高兴认识你！', pinyin: 'Hěn gāoxìng rènshi nǐ!', english: 'Nice to meet you!' },
      { speaker: 'A', hanzi: '我也很高兴认识你。', pinyin: 'Wǒ yě hěn gāoxìng rènshi nǐ.', english: 'Nice to meet you too.' },
    ],
  },
  {
    id: 'restaurant',
    title: 'Ordering food',
    titleZh: '在饭馆',
    level: 'HSK 1',
    scene: 'A customer orders lunch at a noodle shop.',
    roles: { A: 'Waiter', B: 'Customer' },
    lines: [
      { speaker: 'A', hanzi: '你好，你想吃什么？', pinyin: 'Nǐ hǎo, nǐ xiǎng chī shénme?', english: 'Hello, what would you like to eat?' },
      { speaker: 'B', hanzi: '我要一碗牛肉面。', pinyin: 'Wǒ yào yì wǎn niúròu miàn.', english: "I'd like a bowl of beef noodles." },
      { speaker: 'A', hanzi: '你想喝什么？', pinyin: 'Nǐ xiǎng hē shénme?', english: 'What would you like to drink?' },
      { speaker: 'B', hanzi: '一杯茶，谢谢。', pinyin: 'Yì bēi chá, xièxie.', english: 'A cup of tea, thanks.' },
      { speaker: 'A', hanzi: '好的，一共三十五块。', pinyin: 'Hǎo de, yígòng sānshíwǔ kuài.', english: "OK, that's 35 yuan in total." },
    ],
  },
  {
    id: 'shopping',
    title: 'Bargaining at a market',
    titleZh: '买东西',
    level: 'HSK 2',
    scene: 'A shopper haggles over the price of a jacket.',
    roles: { A: 'Shopper', B: 'Seller' },
    lines: [
      { speaker: 'A', hanzi: '这件衣服多少钱？', pinyin: 'Zhè jiàn yīfu duōshao qián?', english: 'How much is this jacket?' },
      { speaker: 'B', hanzi: '两百块。', pinyin: 'Liǎng bǎi kuài.', english: '200 yuan.' },
      { speaker: 'A', hanzi: '太贵了！便宜一点儿吧。', pinyin: 'Tài guì le! Piányi yìdiǎnr ba.', english: 'Too expensive! Make it a little cheaper.' },
      { speaker: 'B', hanzi: '好吧，一百八十块。', pinyin: 'Hǎo ba, yìbǎi bāshí kuài.', english: 'Alright, 180 yuan.' },
      { speaker: 'A', hanzi: '好，我买了。', pinyin: 'Hǎo, wǒ mǎi le.', english: "OK, I'll take it." },
    ],
  },
  {
    id: 'directions',
    title: 'Asking for directions',
    titleZh: '问路',
    level: 'HSK 2',
    scene: 'A visitor asks a local how to find the subway.',
    roles: { A: 'Visitor', B: 'Local' },
    lines: [
      { speaker: 'A', hanzi: '请问，地铁站在哪儿？', pinyin: 'Qǐngwèn, dìtiězhàn zài nǎr?', english: 'Excuse me, where is the subway station?' },
      { speaker: 'B', hanzi: '一直往前走，然后往左拐。', pinyin: 'Yìzhí wǎng qián zǒu, ránhòu wǎng zuǒ guǎi.', english: 'Go straight ahead, then turn left.' },
      { speaker: 'A', hanzi: '远不远？', pinyin: 'Yuǎn bu yuǎn?', english: 'Is it far?' },
      { speaker: 'B', hanzi: '不远，走路五分钟。', pinyin: 'Bù yuǎn, zǒulù wǔ fēnzhōng.', english: "Not far, it's a five-minute walk." },
      { speaker: 'A', hanzi: '谢谢你！', pinyin: 'Xièxie nǐ!', english: 'Thank you!' },
      { speaker: 'B', hanzi: '不客气。', pinyin: 'Bú kèqi.', english: "You're welcome." },
    ],
  },
  {
    id: 'meeting',
    title: 'Before the team meeting',
    titleZh: '在公司',
    level: 'HSK 3',
    scene: 'A new hire checks with a colleague about this morning’s meeting.',
    roles: { A: 'New hire', B: 'Colleague' },
    lines: [
      { speaker: 'A', hanzi: '早上好！今天的会议几点开始？', pinyin: 'Zǎoshang hǎo! Jīntiān de huìyì jǐ diǎn kāishǐ?', english: "Good morning! What time does today's meeting start?" },
      { speaker: 'B', hanzi: '十点开始，在三楼会议室。', pinyin: 'Shí diǎn kāishǐ, zài sān lóu huìyìshì.', english: 'At ten, in the meeting room on the third floor.' },
      { speaker: 'A', hanzi: '我需要准备什么？', pinyin: 'Wǒ xūyào zhǔnbèi shénme?', english: 'What do I need to prepare?' },
      { speaker: 'B', hanzi: '请准备一下上个月的销售数据。', pinyin: 'Qǐng zhǔnbèi yíxià shàng gè yuè de xiāoshòu shùjù.', english: "Please prepare last month's sales data." },
      { speaker: 'A', hanzi: '好的，没问题。', pinyin: 'Hǎo de, méi wèntí.', english: 'OK, no problem.' },
    ],
  },
  {
    id: 'bug',
    title: 'Fixing a bug',
    titleZh: '解决漏洞',
    level: 'HSK 3',
    scene: 'A product manager reports a login bug to an engineer.',
    roles: { A: 'Product manager', B: 'Engineer' },
    lines: [
      { speaker: 'A', hanzi: '新版本有一个漏洞。', pinyin: 'Xīn bǎnběn yǒu yí gè lòudòng.', english: 'The new version has a bug.' },
      { speaker: 'B', hanzi: '什么问题？', pinyin: 'Shénme wèntí?', english: "What's the problem?" },
      { speaker: 'A', hanzi: '用户不能登录。', pinyin: 'Yònghù bù néng dēnglù.', english: "Users can't log in." },
      { speaker: 'B', hanzi: '我马上调试一下。', pinyin: 'Wǒ mǎshàng tiáoshì yíxià.', english: "I'll debug it right away." },
      { speaker: 'A', hanzi: '谢谢，今天能解决吗？', pinyin: 'Xièxie, jīntiān néng jiějué ma?', english: 'Thanks. Can it be fixed today?' },
      { speaker: 'B', hanzi: '应该可以。', pinyin: 'Yīnggāi kěyǐ.', english: 'It should be.' },
    ],
  },
];

export function dialogueById(id) {
  return DIALOGUES.find((d) => d.id === id);
}
