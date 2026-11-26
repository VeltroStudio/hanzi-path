/**
 * Vocabulary data.
 *
 * Each deck is a curated starter set. To add words, append a row to the
 * matching array in RAW using the column order documented below. Word IDs
 * are derived from the deck and the characters (e.g. "hsk1:你好"), so you
 * can reorder or add rows without losing anyone's saved progress.
 *
 * Row format:
 *   [hanzi, pinyin, english, exampleHanzi, examplePinyin, exampleEnglish]
 */

/** Deck metadata, in the order they appear in the UI. */
export const DECKS = [
  { id: 'hsk1', name: 'HSK 1', zh: '一级', group: 'HSK', blurb: 'Greetings, people, food and everyday basics.' },
  { id: 'hsk2', name: 'HSK 2', zh: '二级', group: 'HSK', blurb: 'Time, travel, feelings and simple reasoning.' },
  { id: 'hsk3', name: 'HSK 3', zh: '三级', group: 'HSK', blurb: 'Work, study, culture and expressing opinions.' },
  { id: 'eng', name: 'Engineering', zh: '工程', group: 'Professional', blurb: 'Software, systems and the release cycle.' },
  { id: 'biz', name: 'Business', zh: '商务', group: 'Professional', blurb: 'Clients, contracts, markets and meetings.' },
  { id: 'data', name: 'Data Analytics', zh: '数据分析', group: 'Professional', blurb: 'Metrics, models, trends and dashboards.' },
];

const RAW = {
  hsk1: [
    ['你好', 'nǐ hǎo', 'hello', '你好，我叫李明。', 'Nǐ hǎo, wǒ jiào Lǐ Míng.', 'Hello, my name is Li Ming.'],
    ['谢谢', 'xièxie', 'thank you', '谢谢你的帮助。', 'Xièxie nǐ de bāngzhù.', 'Thank you for your help.'],
    ['再见', 'zàijiàn', 'goodbye', '老师，再见！', 'Lǎoshī, zàijiàn!', 'Goodbye, teacher!'],
    ['我', 'wǒ', 'I; me', '我是学生。', 'Wǒ shì xuésheng.', 'I am a student.'],
    ['你', 'nǐ', 'you', '你是哪国人？', 'Nǐ shì nǎ guó rén?', 'What country are you from?'],
    ['他', 'tā', 'he; him', '他是我的朋友。', 'Tā shì wǒ de péngyou.', 'He is my friend.'],
    ['是', 'shì', 'to be', '这是我的书。', 'Zhè shì wǒ de shū.', 'This is my book.'],
    ['不', 'bù', 'not; no', '我不喝咖啡。', 'Wǒ bù hē kāfēi.', "I don't drink coffee."],
    ['好', 'hǎo', 'good; well', '今天天气很好。', 'Jīntiān tiānqì hěn hǎo.', 'The weather is very good today.'],
    ['人', 'rén', 'person; people', '这里有很多人。', 'Zhèlǐ yǒu hěn duō rén.', 'There are many people here.'],
    ['中国', 'Zhōngguó', 'China', '我想去中国。', 'Wǒ xiǎng qù Zhōngguó.', 'I want to go to China.'],
    ['汉语', 'Hànyǔ', 'Chinese (language)', '我在学习汉语。', 'Wǒ zài xuéxí Hànyǔ.', 'I am studying Chinese.'],
    ['学习', 'xuéxí', 'to study; to learn', '我每天学习一个小时。', 'Wǒ měitiān xuéxí yí gè xiǎoshí.', 'I study for one hour every day.'],
    ['老师', 'lǎoshī', 'teacher', '我们的老师很好。', 'Wǒmen de lǎoshī hěn hǎo.', 'Our teacher is very nice.'],
    ['学生', 'xuésheng', 'student', '他是大学生。', 'Tā shì dàxuéshēng.', 'He is a university student.'],
    ['朋友', 'péngyou', 'friend', '她是我的好朋友。', 'Tā shì wǒ de hǎo péngyou.', 'She is my good friend.'],
    ['喜欢', 'xǐhuan', 'to like', '我喜欢吃米饭。', 'Wǒ xǐhuan chī mǐfàn.', 'I like eating rice.'],
    ['吃', 'chī', 'to eat', '你想吃什么？', 'Nǐ xiǎng chī shénme?', 'What do you want to eat?'],
    ['喝', 'hē', 'to drink', '我想喝水。', 'Wǒ xiǎng hē shuǐ.', 'I want to drink water.'],
    ['水', 'shuǐ', 'water', '请给我一杯水。', 'Qǐng gěi wǒ yì bēi shuǐ.', 'Please give me a glass of water.'],
    ['去', 'qù', 'to go', '我明天去北京。', 'Wǒ míngtiān qù Běijīng.', "I'm going to Beijing tomorrow."],
    ['今天', 'jīntiān', 'today', '今天是星期一。', 'Jīntiān shì xīngqīyī.', 'Today is Monday.'],
    ['明天', 'míngtiān', 'tomorrow', '明天见！', 'Míngtiān jiàn!', 'See you tomorrow!'],
    ['什么', 'shénme', 'what', '这是什么？', 'Zhè shì shénme?', 'What is this?'],
    ['多少', 'duōshao', 'how many; how much', '这个多少钱？', 'Zhège duōshao qián?', 'How much is this?'],
    ['钱', 'qián', 'money', '我没有钱了。', 'Wǒ méiyǒu qián le.', 'I have no money left.'],
    ['家', 'jiā', 'home; family', '我家有四口人。', 'Wǒ jiā yǒu sì kǒu rén.', 'There are four people in my family.'],
    ['工作', 'gōngzuò', 'work; to work', '你在哪儿工作？', 'Nǐ zài nǎr gōngzuò?', 'Where do you work?'],
    ['看', 'kàn', 'to look; to watch; to read', '我喜欢看电影。', 'Wǒ xǐhuan kàn diànyǐng.', 'I like watching movies.'],
    ['说', 'shuō', 'to speak; to say', '你会说汉语吗？', 'Nǐ huì shuō Hànyǔ ma?', 'Can you speak Chinese?'],
  ],
  hsk2: [
    ['帮助', 'bāngzhù', 'to help; help', '他经常帮助我。', 'Tā jīngcháng bāngzhù wǒ.', 'He often helps me.'],
    ['准备', 'zhǔnbèi', 'to prepare', '我在准备考试。', 'Wǒ zài zhǔnbèi kǎoshì.', "I'm preparing for the exam."],
    ['考试', 'kǎoshì', 'exam; test', '明天有汉语考试。', 'Míngtiān yǒu Hànyǔ kǎoshì.', "There's a Chinese exam tomorrow."],
    ['时间', 'shíjiān', 'time', '你有时间吗？', 'Nǐ yǒu shíjiān ma?', 'Do you have time?'],
    ['问题', 'wèntí', 'question; problem', '我有一个问题。', 'Wǒ yǒu yí gè wèntí.', 'I have a question.'],
    ['觉得', 'juéde', 'to think; to feel', '我觉得这个很有意思。', 'Wǒ juéde zhège hěn yǒu yìsi.', 'I think this is very interesting.'],
    ['知道', 'zhīdào', 'to know', '我不知道他的名字。', 'Wǒ bù zhīdào tā de míngzi.', "I don't know his name."],
    ['开始', 'kāishǐ', 'to begin; to start', '电影八点开始。', 'Diànyǐng bā diǎn kāishǐ.', 'The movie starts at eight.'],
    ['旅游', 'lǚyóu', 'to travel; tourism', '我们打算去上海旅游。', 'Wǒmen dǎsuàn qù Shànghǎi lǚyóu.', 'We plan to travel to Shanghai.'],
    ['公司', 'gōngsī', 'company', '他在一家大公司工作。', 'Tā zài yì jiā dà gōngsī gōngzuò.', 'He works at a big company.'],
    ['便宜', 'piányi', 'cheap', '这件衣服很便宜。', 'Zhè jiàn yīfu hěn piányi.', 'This piece of clothing is very cheap.'],
    ['运动', 'yùndòng', 'sport; to exercise', '我每天早上运动。', 'Wǒ měitiān zǎoshang yùndòng.', 'I exercise every morning.'],
    ['身体', 'shēntǐ', 'body; health', '你身体好吗？', 'Nǐ shēntǐ hǎo ma?', 'How is your health?'],
    ['快乐', 'kuàilè', 'happy', '生日快乐！', 'Shēngrì kuàilè!', 'Happy birthday!'],
    ['因为', 'yīnwèi', 'because', '因为下雨，我没去。', 'Yīnwèi xià yǔ, wǒ méi qù.', "Because it rained, I didn't go."],
    ['所以', 'suǒyǐ', 'so; therefore', '我很累，所以想休息。', 'Wǒ hěn lèi, suǒyǐ xiǎng xiūxi.', "I'm tired, so I want to rest."],
    ['已经', 'yǐjīng', 'already', '我已经吃饭了。', 'Wǒ yǐjīng chī fàn le.', "I've already eaten."],
    ['介绍', 'jièshào', 'to introduce', '我来介绍一下。', 'Wǒ lái jièshào yíxià.', 'Let me introduce (them).'],
    ['希望', 'xīwàng', 'to hope; hope', '希望你喜欢。', 'Xīwàng nǐ xǐhuan.', 'I hope you like it.'],
    ['机场', 'jīchǎng', 'airport', '我们去机场吧。', 'Wǒmen qù jīchǎng ba.', "Let's go to the airport."],
    ['房间', 'fángjiān', 'room', '我的房间很小。', 'Wǒ de fángjiān hěn xiǎo.', 'My room is very small.'],
    ['手机', 'shǒujī', 'mobile phone', '我的手机没电了。', 'Wǒ de shǒujī méi diàn le.', 'My phone is out of battery.'],
    ['意思', 'yìsi', 'meaning', '这个字是什么意思？', 'Zhège zì shì shénme yìsi?', 'What does this character mean?'],
    ['告诉', 'gàosu', 'to tell', '请告诉我你的电话号码。', 'Qǐng gàosu wǒ nǐ de diànhuà hàomǎ.', 'Please tell me your phone number.'],
    ['一起', 'yìqǐ', 'together', '我们一起去吧。', 'Wǒmen yìqǐ qù ba.', "Let's go together."],
  ],
  hsk3: [
    ['解决', 'jiějué', 'to solve; to resolve', '这个问题很难解决。', 'Zhège wèntí hěn nán jiějué.', 'This problem is hard to solve.'],
    ['认真', 'rènzhēn', 'conscientious; serious', '她工作很认真。', 'Tā gōngzuò hěn rènzhēn.', 'She works very conscientiously.'],
    ['检查', 'jiǎnchá', 'to check; to inspect', '请检查一下你的作业。', 'Qǐng jiǎnchá yíxià nǐ de zuòyè.', 'Please check your homework.'],
    ['环境', 'huánjìng', 'environment', '这里的环境很好。', 'Zhèlǐ de huánjìng hěn hǎo.', 'The environment here is very nice.'],
    ['经常', 'jīngcháng', 'often; frequently', '我经常去图书馆。', 'Wǒ jīngcháng qù túshūguǎn.', 'I often go to the library.'],
    ['选择', 'xuǎnzé', 'to choose; choice', '你可以选择一个。', 'Nǐ kěyǐ xuǎnzé yí gè.', 'You can choose one.'],
    ['需要', 'xūyào', 'to need', '我需要你的帮助。', 'Wǒ xūyào nǐ de bāngzhù.', 'I need your help.'],
    ['会议', 'huìyì', 'meeting; conference', '会议三点开始。', 'Huìyì sān diǎn kāishǐ.', 'The meeting starts at three.'],
    ['完成', 'wánchéng', 'to complete; to finish', '我已经完成了作业。', 'Wǒ yǐjīng wánchéng le zuòyè.', "I've already finished my homework."],
    ['简单', 'jiǎndān', 'simple', '这个问题很简单。', 'Zhège wèntí hěn jiǎndān.', 'This question is very simple.'],
    ['重要', 'zhòngyào', 'important', '健康非常重要。', 'Jiànkāng fēicháng zhòngyào.', 'Health is very important.'],
    ['打算', 'dǎsuàn', 'to plan; to intend', '你周末打算做什么？', 'Nǐ zhōumò dǎsuàn zuò shénme?', 'What do you plan to do this weekend?'],
    ['影响', 'yǐngxiǎng', 'to affect; influence', '天气影响了我们的计划。', 'Tiānqì yǐngxiǎng le wǒmen de jìhuà.', 'The weather affected our plans.'],
    ['发现', 'fāxiàn', 'to discover; to find', '我发现了一个问题。', 'Wǒ fāxiàn le yí gè wèntí.', 'I found a problem.'],
    ['机会', 'jīhuì', 'opportunity; chance', '这是一个好机会。', 'Zhè shì yí gè hǎo jīhuì.', 'This is a good opportunity.'],
    ['习惯', 'xíguàn', 'habit; to be used to', '我习惯早上喝咖啡。', 'Wǒ xíguàn zǎoshang hē kāfēi.', "I'm used to drinking coffee in the morning."],
    ['关心', 'guānxīn', 'to care about', '谢谢你关心我。', 'Xièxie nǐ guānxīn wǒ.', 'Thank you for caring about me.'],
    ['同意', 'tóngyì', 'to agree', '我同意你的看法。', 'Wǒ tóngyì nǐ de kànfǎ.', 'I agree with your view.'],
    ['应该', 'yīnggāi', 'should; ought to', '你应该早点休息。', 'Nǐ yīnggāi zǎo diǎn xiūxi.', 'You should get some rest earlier.'],
    ['历史', 'lìshǐ', 'history', '我对中国历史很感兴趣。', 'Wǒ duì Zhōngguó lìshǐ hěn gǎn xìngqù.', "I'm very interested in Chinese history."],
    ['文化', 'wénhuà', 'culture', '我喜欢中国文化。', 'Wǒ xǐhuan Zhōngguó wénhuà.', 'I like Chinese culture.'],
    ['世界', 'shìjiè', 'world', '世界很大。', 'Shìjiè hěn dà.', 'The world is very big.'],
    ['满意', 'mǎnyì', 'satisfied', '客人对服务很满意。', 'Kèrén duì fúwù hěn mǎnyì.', 'The guests are very satisfied with the service.'],
    ['提高', 'tígāo', 'to improve; to raise', '我想提高我的汉语水平。', 'Wǒ xiǎng tígāo wǒ de Hànyǔ shuǐpíng.', 'I want to improve my Chinese level.'],
    ['电子邮件', 'diànzǐ yóujiàn', 'email', '请给我发电子邮件。', 'Qǐng gěi wǒ fā diànzǐ yóujiàn.', 'Please send me an email.'],
  ],
  eng: [
    ['工程师', 'gōngchéngshī', 'engineer', '她是一名软件工程师。', 'Tā shì yì míng ruǎnjiàn gōngchéngshī.', 'She is a software engineer.'],
    ['软件', 'ruǎnjiàn', 'software', '这个软件很好用。', 'Zhège ruǎnjiàn hěn hǎo yòng.', 'This software is easy to use.'],
    ['硬件', 'yìngjiàn', 'hardware', '硬件出了问题。', 'Yìngjiàn chū le wèntí.', 'Something went wrong with the hardware.'],
    ['设计', 'shèjì', 'design; to design', '我们需要重新设计这个系统。', 'Wǒmen xūyào chóngxīn shèjì zhège xìtǒng.', 'We need to redesign this system.'],
    ['系统', 'xìtǒng', 'system', '系统正在升级。', 'Xìtǒng zhèngzài shēngjí.', 'The system is being upgraded.'],
    ['测试', 'cèshì', 'test; to test', '上线以前要先测试。', 'Shàngxiàn yǐqián yào xiān cèshì.', 'We must test before going live.'],
    ['代码', 'dàimǎ', 'code (source code)', '请帮我看一下这段代码。', 'Qǐng bāng wǒ kàn yíxià zhè duàn dàimǎ.', 'Please take a look at this code for me.'],
    ['程序', 'chéngxù', 'program', '这个程序运行得很快。', 'Zhège chéngxù yùnxíng de hěn kuài.', 'This program runs very fast.'],
    ['数据库', 'shùjùkù', 'database', '数据保存在数据库里。', 'Shùjù bǎocún zài shùjùkù lǐ.', 'The data is stored in the database.'],
    ['服务器', 'fúwùqì', 'server', '服务器现在很稳定。', 'Fúwùqì xiànzài hěn wěndìng.', 'The server is very stable now.'],
    ['网络', 'wǎngluò', 'network; internet', '网络有点儿慢。', 'Wǎngluò yǒudiǎnr màn.', 'The network is a bit slow.'],
    ['漏洞', 'lòudòng', 'bug; vulnerability', '我们发现了一个安全漏洞。', 'Wǒmen fāxiàn le yí gè ānquán lòudòng.', 'We found a security vulnerability.'],
    ['部署', 'bùshǔ', 'to deploy', '新版本今天晚上部署。', 'Xīn bǎnběn jīntiān wǎnshang bùshǔ.', 'The new version deploys tonight.'],
    ['版本', 'bǎnběn', 'version', '请更新到最新版本。', 'Qǐng gēngxīn dào zuìxīn bǎnběn.', 'Please update to the latest version.'],
    ['功能', 'gōngnéng', 'function; feature', '这个功能很实用。', 'Zhège gōngnéng hěn shíyòng.', 'This feature is very practical.'],
    ['接口', 'jiēkǒu', 'interface; API', '这个接口需要更新文档。', 'Zhège jiēkǒu xūyào gēngxīn wéndàng.', "This API's documentation needs updating."],
    ['调试', 'tiáoshì', 'to debug', '我花了两个小时调试程序。', 'Wǒ huā le liǎng gè xiǎoshí tiáoshì chéngxù.', 'I spent two hours debugging the program.'],
    ['架构', 'jiàgòu', 'architecture', '我们的系统架构很清楚。', 'Wǒmen de xìtǒng jiàgòu hěn qīngchu.', 'Our system architecture is very clear.'],
    ['效率', 'xiàolǜ', 'efficiency', '新工具提高了效率。', 'Xīn gōngjù tígāo le xiàolǜ.', 'The new tool improved efficiency.'],
    ['项目', 'xiàngmù', 'project', '这个项目下个月完成。', 'Zhège xiàngmù xià gè yuè wánchéng.', 'This project will be completed next month.'],
  ],
  biz: [
    ['商业', 'shāngyè', 'business; commerce', '他对商业很感兴趣。', 'Tā duì shāngyè hěn gǎn xìngqù.', 'He is very interested in business.'],
    ['客户', 'kèhù', 'client; customer', '我们要先了解客户的需求。', 'Wǒmen yào xiān liǎojiě kèhù de xūqiú.', "We need to understand the client's needs first."],
    ['合同', 'hétong', 'contract', '双方已经签了合同。', 'Shuāngfāng yǐjīng qiān le hétong.', 'Both parties have signed the contract.'],
    ['市场', 'shìchǎng', 'market', '中国市场很大。', 'Zhōngguó shìchǎng hěn dà.', 'The Chinese market is very big.'],
    ['价格', 'jiàgé', 'price', '这个价格比较合理。', 'Zhège jiàgé bǐjiào hélǐ.', 'This price is fairly reasonable.'],
    ['销售', 'xiāoshòu', 'sales; to sell', '今年的销售增长了百分之十。', 'Jīnnián de xiāoshòu zēngzhǎng le bǎi fēn zhī shí.', "This year's sales grew by ten percent."],
    ['利润', 'lìrùn', 'profit', '公司的利润提高了。', 'Gōngsī de lìrùn tígāo le.', "The company's profit increased."],
    ['投资', 'tóuzī', 'investment; to invest', '他们打算投资新项目。', 'Tāmen dǎsuàn tóuzī xīn xiàngmù.', 'They plan to invest in a new project.'],
    ['谈判', 'tánpàn', 'negotiation; to negotiate', '谈判进行得很顺利。', 'Tánpàn jìnxíng de hěn shùnlì.', 'The negotiation went smoothly.'],
    ['合作', 'hézuò', 'cooperation; to cooperate', '希望我们合作愉快！', 'Xīwàng wǒmen hézuò yúkuài!', 'Here’s to a great partnership!'],
    ['会议室', 'huìyìshì', 'meeting room', '会议室在三楼。', 'Huìyìshì zài sān lóu.', 'The meeting room is on the third floor.'],
    ['经理', 'jīnglǐ', 'manager', '我们经理今天出差了。', 'Wǒmen jīnglǐ jīntiān chūchāi le.', 'Our manager is on a business trip today.'],
    ['出差', 'chūchāi', 'to go on a business trip', '我下周去上海出差。', 'Wǒ xià zhōu qù Shànghǎi chūchāi.', "I'm going to Shanghai on business next week."],
    ['名片', 'míngpiàn', 'business card', '这是我的名片。', 'Zhè shì wǒ de míngpiàn.', 'This is my business card.'],
    ['预算', 'yùsuàn', 'budget', '这个项目的预算不够。', 'Zhège xiàngmù de yùsuàn bú gòu.', "This project's budget isn't enough."],
    ['战略', 'zhànlüè', 'strategy', '公司需要新的战略。', 'Gōngsī xūyào xīn de zhànlüè.', 'The company needs a new strategy.'],
    ['竞争', 'jìngzhēng', 'competition; to compete', '市场竞争很激烈。', 'Shìchǎng jìngzhēng hěn jīliè.', 'Market competition is fierce.'],
    ['品牌', 'pǐnpái', 'brand', '这个品牌很有名。', 'Zhège pǐnpái hěn yǒumíng.', 'This brand is very famous.'],
    ['报告', 'bàogào', 'report', '我明天交报告。', 'Wǒ míngtiān jiāo bàogào.', "I'll hand in the report tomorrow."],
    ['收入', 'shōurù', 'income; revenue', '公司的收入稳定增长。', 'Gōngsī de shōurù wěndìng zēngzhǎng.', "The company's revenue is growing steadily."],
  ],
  data: [
    ['数据', 'shùjù', 'data', '我们需要更多的数据。', 'Wǒmen xūyào gèng duō de shùjù.', 'We need more data.'],
    ['分析', 'fēnxī', 'analysis; to analyze', '他在分析销售数据。', 'Tā zài fēnxī xiāoshòu shùjù.', 'He is analyzing the sales data.'],
    ['统计', 'tǒngjì', 'statistics', '我学过统计学。', 'Wǒ xué guo tǒngjìxué.', 'I have studied statistics.'],
    ['图表', 'túbiǎo', 'chart; graph', '这个图表很清楚。', 'Zhège túbiǎo hěn qīngchu.', 'This chart is very clear.'],
    ['趋势', 'qūshì', 'trend', '数据显示上升的趋势。', 'Shùjù xiǎnshì shàngshēng de qūshì.', 'The data shows an upward trend.'],
    ['平均值', 'píngjūnzhí', 'average; mean', '请计算平均值。', 'Qǐng jìsuàn píngjūnzhí.', 'Please calculate the average.'],
    ['样本', 'yàngběn', 'sample', '这个样本太小了。', 'Zhège yàngběn tài xiǎo le.', 'This sample is too small.'],
    ['模型', 'móxíng', 'model', '我们训练了一个新模型。', 'Wǒmen xùnliàn le yí gè xīn móxíng.', 'We trained a new model.'],
    ['预测', 'yùcè', 'forecast; to predict', '模型预测明年会增长。', 'Móxíng yùcè míngnián huì zēngzhǎng.', 'The model predicts growth next year.'],
    ['指标', 'zhǐbiāo', 'metric; indicator', '这是最重要的指标。', 'Zhè shì zuì zhòngyào de zhǐbiāo.', 'This is the most important metric.'],
    ['可视化', 'kěshìhuà', 'visualization', '数据可视化让结果更清楚。', 'Shùjù kěshìhuà ràng jiéguǒ gèng qīngchu.', 'Data visualization makes results clearer.'],
    ['结果', 'jiéguǒ', 'result; outcome', '结果和我们想的一样。', 'Jiéguǒ hé wǒmen xiǎng de yíyàng.', 'The result is just what we expected.'],
    ['百分比', 'bǎifēnbǐ', 'percentage', '请用百分比表示。', 'Qǐng yòng bǎifēnbǐ biǎoshì.', 'Please express it as a percentage.'],
    ['增长', 'zēngzhǎng', 'growth; to grow', '用户数量增长很快。', 'Yònghù shùliàng zēngzhǎng hěn kuài.', 'The number of users is growing fast.'],
    ['相关性', 'xiāngguānxìng', 'correlation', '这两个变量有很强的相关性。', 'Zhè liǎng gè biànliàng yǒu hěn qiáng de xiāngguānxìng.', 'These two variables are strongly correlated.'],
    ['变量', 'biànliàng', 'variable', '我们需要控制这个变量。', 'Wǒmen xūyào kòngzhì zhège biànliàng.', 'We need to control this variable.'],
    ['数据集', 'shùjùjí', 'dataset', '这个数据集有一百万行。', 'Zhège shùjùjí yǒu yìbǎi wàn háng.', 'This dataset has one million rows.'],
    ['清洗', 'qīngxǐ', 'to clean (data)', '分析以前要先清洗数据。', 'Fēnxī yǐqián yào xiān qīngxǐ shùjù.', 'Data must be cleaned before analysis.'],
    ['仪表盘', 'yíbiǎopán', 'dashboard', '经理每天看仪表盘。', 'Jīnglǐ měitiān kàn yíbiǎopán.', 'The manager checks the dashboard every day.'],
    ['查询', 'cháxún', 'query; to look up', '这个查询运行得很慢。', 'Zhège cháxún yùnxíng de hěn màn.', 'This query runs very slowly.'],
  ],
};

/**
 * @typedef {Object} Word
 * @property {string} id       Stable identifier, "deck:hanzi".
 * @property {string} deck     Deck id.
 * @property {string} hanzi    Simplified characters.
 * @property {string} pinyin   Pinyin with tone marks.
 * @property {string} english  English meaning.
 * @property {{hanzi:string, pinyin:string, english:string}} example
 */

/** @type {Word[]} Every word across all decks. */
export const WORDS = Object.entries(RAW).flatMap(([deck, rows]) =>
  rows.map(([hanzi, pinyin, english, exHanzi, exPinyin, exEnglish]) => ({
    id: `${deck}:${hanzi}`,
    deck,
    hanzi,
    pinyin,
    english,
    example: { hanzi: exHanzi, pinyin: exPinyin, english: exEnglish },
  })),
);

/** Fast lookup by id. */
export const WORDS_BY_ID = new Map(WORDS.map((w) => [w.id, w]));

/** All words in one deck, or every word when deckId is "all". */
export function wordsInDeck(deckId) {
  return deckId === 'all' ? WORDS : WORDS.filter((w) => w.deck === deckId);
}

export function deckById(deckId) {
  return DECKS.find((d) => d.id === deckId);
}
