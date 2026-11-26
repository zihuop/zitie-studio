/* 拼音数据：声母 / 韵母 / 整体认读 / 带调韵母（标准方案表，事实数据） */
(function (Z) {
  Z.data = Z.data || {};

  Z.data.shengmu = 'b p m f d t n l g k h j q x zh ch sh r z c s y w'.split(' ');
  Z.data.yunmu = 'a o e i u ü ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong'.split(' ');
  Z.data.zhengti = 'zhi chi shi ri zi ci si yi wu yu ye yue yuan yin yun ying'.split(' ');

  Z.data.tones = function (base) {
    return [base + 'ˉ', base + 'ˊ', base + 'ˇ', base + 'ˋ'];
  };

  Z.data.yunmuTone = function (v) {
    const map = {
      a: 'ā á ǎ à', o: 'ō ó ǒ ò', e: 'ē é ě è', i: 'ī í ǐ ì', u: 'ū ú ǔ ù', 'ü': 'ǖ ǘ ǚ ǜ',
      ai: 'āi ái ǎi ài', ei: 'ēi éi ěi èi', ui: 'uī uí uǐ uì', ao: 'āo áo ǎo ào', ou: 'ōu óu ǒu òu',
      iu: 'iū iú iǔ iù', ie: 'iē ié iě iè', 'üe': 'üē üé üě üè', er: 'ēr ér ěr èr',
      an: 'ān án ǎn àn', en: 'ēn én ěn èn', in: 'īn ín ǐn ìn', un: 'ūn ún ǔn ùn', 'ün': 'ǖn ǘn ǚn ǜn',
      ang: 'āng áng ǎng àng', eng: 'ēng éng ěng èng', ing: 'īng íng ǐng ìng', ong: 'ōng óng ǒng òng',
    };
    return (map[v] || '').split(' ');
  };

  // 常用音节的四声示范（用于拼音字帖示例内容）
  Z.data.syllables = [
    'mā má mǎ mà', 'bà bō bí bǐ', 'pō pá pǒ pò', 'fā fá fǎ fà',
    'dā dá dǎ dà', 'tā tí tǐ tì', 'nī ní nǐ nì', 'lā lá lǎ là',
    'gā gé gǔ gù', 'kā ké kě kè', 'hā hé hǔ hù', 'jī jí jǐ jì',
    'qī qí qǐ qì', 'xī xí xǐ xì', 'zhī zhí zhǐ zhì', 'chī chí chǐ chì',
    'shī shí shǐ shì', 'rì rén rèn', 'zī zǐ zì', 'cā cá cǎ Cà',
  ];

  Z.data.pinyinTemplates = [
    { label: '声母 23', text: Z.data.shengmu.join(' ') },
    { label: '韵母 24', text: Z.data.yunmu.join(' ') },
    { label: '整体认读 16', text: Z.data.zhengti.join(' ') },
    { label: 'a 四声', text: Z.data.yunmuTone('a').join(' ') },
    { label: 'o 四声', text: Z.data.yunmuTone('o').join(' ') },
    { label: 'e 四声', text: Z.data.yunmuTone('e').join(' ') },
    { label: 'i 四声', text: Z.data.yunmuTone('i').join(' ') },
    { label: 'u 四声', text: Z.data.yunmuTone('u').join(' ') },
    { label: 'ü 四声', text: Z.data.yunmuTone('ü').join(' ') },
    { label: 'ai/ei/ui', text: Z.data.yunmuTone('ai').concat(Z.data.yunmuTone('ei'), Z.data.yunmuTone('ui')).join(' ') },
    { label: 'an/en/in', text: Z.data.yunmuTone('an').concat(Z.data.yunmuTone('en'), Z.data.yunmuTone('in')).join(' ') },
    { label: 'ang/eng/ing', text: Z.data.yunmuTone('ang').concat(Z.data.yunmuTone('eng'), Z.data.yunmuTone('ing')).join(' ') },
  ];
})(window.ZT);
