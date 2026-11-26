/* 英文练习内容（自主编排的高频词表与句子） */
(function (Z) {
  Z.data = Z.data || {};

  Z.data.enLetters = {
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    lower: 'abcdefghijklmnopqrstuvwxyz'.split(''),
  };

  Z.data.enGroups = [
    { name: '元音', text: 'Aa Ee Ii Oo Uu' },
    { name: '顺笔组 c 族', text: 'c C o O a Q G' },
    { name: '竖笔组', text: 'l L t T i I b d h k' },
    { name: '斜笔组', text: 'v V w W x X y Y z Z' },
    { name: '易混字母', text: 'b d p q n m u v I l' },
  ];

  Z.data.enWords = [
    { name: '数字 1-20', text: 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty' },
    { name: '颜色', text: 'red blue green yellow black white pink brown orange purple grey' },
    { name: '动物', text: 'cat dog fish bird bear tiger panda horse sheep duck monkey rabbit' },
    { name: '食物', text: 'rice egg milk bread apple banana orange cake candy noodle' },
    { name: '文具', text: 'pen pencil book bag ruler eraser paper desk chair' },
    { name: '家庭', text: 'father mother brother sister family grandpa grandma me you' },
    { name: '身体', text: 'head eye ear nose mouth hand foot arm leg back' },
    { name: '学校', text: 'school teacher class friend learn read write draw sing play' },
    { name: '天气', text: 'sun rain wind snow cloud hot cold warm cool weather' },
    { name: '动作', text: 'run jump walk swim eat drink sleep read write open close' },
  ];

  Z.data.enSentences = [
    { name: '启蒙短句', text: 'I am a student.\nI like apples.\nThis is my book.\nThe cat is black.' },
    { name: '日常对话', text: 'How are you? I am fine.\nWhat is this? It is a pen.\nThank you very much.\nSee you tomorrow.' },
    { name: '描写句', text: 'The sun is bright today.\nI have a small red bag.\nMy mother cooks nice food.\nWe play football after school.' },
    { name: '字母表整行', text: 'AaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPpQqRrSsTtUuVvWwXxYyZz' },
  ];

  Z.data.enStyles = [
    { value: 'print', label: '手写印刷体（一年级）' },
    { value: 'italic', label: '意大利斜体（字头右倾）' },
    { value: 'joined', label: '联笔行书（高年级）' },
  ];
})(window.ZT);
