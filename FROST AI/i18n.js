(() => {
  "use strict";
  const packs = {
    "es": {"New chat":"Nuevo chat","Refresh chats":"Actualizar chats","Plugins":"Complementos","Worldwide Chat":"Chat mundial","Search chats...":"Buscar chats...","Chats":"Chats","Pinned Chats📌":"Chats fijados📌","YOUR CHATS":"TUS CHATS","PINNED CHATS":"CHATS FIJADOS","Ready":"Listo","Settings":"Configuración","Support":"Soporte","Install app":"Instalar aplicación","Sign out":"Cerrar sesión","Message FROSTGPT™...":"Mensaje para FROSTGPT™...","Attach files":"Adjuntar archivos","Choose a GIF":"Elegir un GIF","Think":"Razonar","Dictate":"Dictar","Copy code":"Copiar código","Copied!":"¡Copiado!","Copy failed":"Error al copiar"},
    "fr": {"New chat":"Nouvelle discussion","Refresh chats":"Actualiser les discussions","Plugins":"Extensions","Worldwide Chat":"Discussion mondiale","Search chats...":"Rechercher des discussions...","Chats":"Discussions","Pinned Chats📌":"Discussions épinglées📌","YOUR CHATS":"VOS DISCUSSIONS","PINNED CHATS":"DISCUSSIONS ÉPINGLÉES","Ready":"Prêt","Settings":"Paramètres","Support":"Assistance","Install app":"Installer l’application","Sign out":"Se déconnecter","Message FROSTGPT™...":"Message à FROSTGPT™...","Attach files":"Joindre des fichiers","Choose a GIF":"Choisir un GIF","Think":"Réfléchir","Dictate":"Dicter","Copy code":"Copier le code","Copied!":"Copié !","Copy failed":"Échec de la copie"},
    "de": {"New chat":"Neuer Chat","Refresh chats":"Chats aktualisieren","Plugins":"Plugins","Worldwide Chat":"Weltweiter Chat","Search chats...":"Chats suchen...","Chats":"Chats","Pinned Chats📌":"Angeheftete Chats📌","YOUR CHATS":"DEINE CHATS","PINNED CHATS":"ANGEHEFTETE CHATS","Ready":"Bereit","Settings":"Einstellungen","Support":"Support","Install app":"App installieren","Sign out":"Abmelden","Message FROSTGPT™...":"Nachricht an FROSTGPT™...","Attach files":"Dateien anhängen","Choose a GIF":"GIF auswählen","Think":"Denken","Dictate":"Diktieren","Copy code":"Code kopieren","Copied!":"Kopiert!","Copy failed":"Kopieren fehlgeschlagen"},
    "pt": {"New chat":"Novo chat","Refresh chats":"Atualizar chats","Plugins":"Plugins","Worldwide Chat":"Chat mundial","Search chats...":"Pesquisar chats...","Chats":"Chats","Pinned Chats📌":"Chats fixados📌","YOUR CHATS":"SEUS CHATS","PINNED CHATS":"CHATS FIXADOS","Ready":"Pronto","Settings":"Configurações","Support":"Suporte","Install app":"Instalar aplicativo","Sign out":"Sair","Message FROSTGPT™...":"Mensagem para FROSTGPT™...","Attach files":"Anexar arquivos","Choose a GIF":"Escolher um GIF","Think":"Pensar","Dictate":"Ditado","Copy code":"Copiar código","Copied!":"Copiado!","Copy failed":"Falha ao copiar"},
    "it": {"New chat":"Nuova chat","Refresh chats":"Aggiorna chat","Plugins":"Plugin","Worldwide Chat":"Chat mondiale","Search chats...":"Cerca chat...","Chats":"Chat","Pinned Chats📌":"Chat fissate📌","YOUR CHATS":"LE TUE CHAT","PINNED CHATS":"CHAT FISSATE","Ready":"Pronto","Settings":"Impostazioni","Support":"Assistenza","Install app":"Installa app","Sign out":"Esci","Message FROSTGPT™...":"Messaggio per FROSTGPT™...","Attach files":"Allega file","Choose a GIF":"Scegli una GIF","Think":"Ragiona","Dictate":"Detta","Copy code":"Copia codice","Copied!":"Copiato!","Copy failed":"Copia non riuscita"},
    "nl": {"New chat":"Nieuwe chat","Refresh chats":"Chats vernieuwen","Plugins":"Plug-ins","Worldwide Chat":"Wereldwijde chat","Search chats...":"Chats zoeken...","Chats":"Chats","Pinned Chats📌":"Vastgemaakte chats📌","YOUR CHATS":"JOUW CHATS","PINNED CHATS":"VASTGEMAAKTE CHATS","Ready":"Gereed","Settings":"Instellingen","Support":"Ondersteuning","Install app":"App installeren","Sign out":"Uitloggen","Message FROSTGPT™...":"Bericht aan FROSTGPT™...","Attach files":"Bestanden bijvoegen","Choose a GIF":"Kies een GIF","Think":"Denken","Dictate":"Dicteren","Copy code":"Code kopiëren","Copied!":"Gekopieerd!","Copy failed":"Kopiëren mislukt"},
    "ja": {"New chat":"新しいチャット","Refresh chats":"チャットを更新","Plugins":"プラグイン","Worldwide Chat":"ワールドワイドチャット","Search chats...":"チャットを検索...","Chats":"チャット","Pinned Chats📌":"ピン留めしたチャット📌","YOUR CHATS":"あなたのチャット","PINNED CHATS":"ピン留めしたチャット","Ready":"準備完了","Settings":"設定","Support":"サポート","Install app":"アプリをインストール","Sign out":"ログアウト","Message FROSTGPT™...":"FROSTGPT™ にメッセージ...","Attach files":"ファイルを添付","Choose a GIF":"GIFを選択","Think":"思考","Dictate":"音声入力","Copy code":"コードをコピー","Copied!":"コピーしました","Copy failed":"コピーに失敗しました"},
    "ko": {"New chat":"새 채팅","Refresh chats":"채팅 새로고침","Plugins":"플러그인","Worldwide Chat":"월드와이드 채팅","Search chats...":"채팅 검색...","Chats":"채팅","Pinned Chats📌":"고정된 채팅📌","YOUR CHATS":"내 채팅","PINNED CHATS":"고정된 채팅","Ready":"준비됨","Settings":"설정","Support":"지원","Install app":"앱 설치","Sign out":"로그아웃","Message FROSTGPT™...":"FROSTGPT™에 메시지 보내기...","Attach files":"파일 첨부","Choose a GIF":"GIF 선택","Think":"생각하기","Dictate":"받아쓰기","Copy code":"코드 복사","Copied!":"복사됨!","Copy failed":"복사 실패"},
    "zh": {"New chat":"新建聊天","Refresh chats":"刷新聊天","Plugins":"插件","Worldwide Chat":"全球聊天","Search chats...":"搜索聊天...","Chats":"聊天","Pinned Chats📌":"置顶聊天📌","YOUR CHATS":"你的聊天","PINNED CHATS":"置顶聊天","Ready":"就绪","Settings":"设置","Support":"支持","Install app":"安装应用","Sign out":"退出登录","Message FROSTGPT™...":"发送消息给 FROSTGPT™...","Attach files":"附加文件","Choose a GIF":"选择 GIF","Think":"思考","Dictate":"听写","Copy code":"复制代码","Copied!":"已复制！","Copy failed":"复制失败"},
    "ar": {"New chat":"محادثة جديدة","Refresh chats":"تحديث المحادثات","Plugins":"الإضافات","Worldwide Chat":"الدردشة العالمية","Search chats...":"ابحث في المحادثات...","Chats":"المحادثات","Pinned Chats📌":"المحادثات المثبتة📌","YOUR CHATS":"محادثاتك","PINNED CHATS":"المحادثات المثبتة","Ready":"جاهز","Settings":"الإعدادات","Support":"الدعم","Install app":"تثبيت التطبيق","Sign out":"تسجيل الخروج","Message FROSTGPT™...":"أرسل رسالة إلى FROSTGPT™...","Attach files":"إرفاق ملفات","Choose a GIF":"اختر صورة GIF","Think":"تفكير","Dictate":"إملاء","Copy code":"نسخ الرمز","Copied!":"تم النسخ!","Copy failed":"فشل النسخ"},
    "hi": {"New chat":"नई चैट","Refresh chats":"चैट रीफ़्रेश करें","Plugins":"प्लगइन्स","Worldwide Chat":"विश्वव्यापी चैट","Search chats...":"चैट खोजें...","Chats":"चैट","Pinned Chats📌":"पिन की गई चैट📌","YOUR CHATS":"आपकी चैट","PINNED CHATS":"पिन की गई चैट","Ready":"तैयार","Settings":"सेटिंग्स","Support":"सहायता","Install app":"ऐप इंस्टॉल करें","Sign out":"साइन आउट","Message FROSTGPT™...":"FROSTGPT™ को संदेश...","Attach files":"फ़ाइलें जोड़ें","Choose a GIF":"GIF चुनें","Think":"सोचें","Dictate":"बोलकर लिखें","Copy code":"कोड कॉपी करें","Copied!":"कॉपी हो गया!","Copy failed":"कॉपी विफल"},
    "ru": {"New chat":"Новый чат","Refresh chats":"Обновить чаты","Plugins":"Плагины","Worldwide Chat":"Мировой чат","Search chats...":"Поиск чатов...","Chats":"Чаты","Pinned Chats📌":"Закреплённые чаты📌","YOUR CHATS":"ВАШИ ЧАТЫ","PINNED CHATS":"ЗАКРЕПЛЁННЫЕ ЧАТЫ","Ready":"Готово","Settings":"Настройки","Support":"Поддержка","Install app":"Установить приложение","Sign out":"Выйти","Message FROSTGPT™...":"Сообщение для FROSTGPT™...","Attach files":"Прикрепить файлы","Choose a GIF":"Выбрать GIF","Think":"Думать","Dictate":"Диктовать","Copy code":"Копировать код","Copied!":"Скопировано!","Copy failed":"Не удалось скопировать"}
  };
  const original = new WeakMap();
  const excluded = node => node.closest("#chat, .message-content, #historyList, #pinnedMessagesList, textarea, input, script, style, code, pre, select");
  function translateElement(root, pack) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (excluded(node.parentElement)) continue;
      if (!original.has(node)) original.set(node, node.nodeValue);
      const source = original.get(node).trim();
      if (!source) continue;
      const translated = pack[source];
      if (translated) {
        const leading = original.get(node).match(/^\s*/)?.[0] || "";
        const trailing = original.get(node).match(/\s*$/)?.[0] || "";
        node.nodeValue = leading + translated + trailing;
      } else if (node.nodeValue !== original.get(node)) node.nodeValue = original.get(node);
    }
    root.querySelectorAll("[placeholder],[title],[aria-label]").forEach(el => {
      if (excluded(el)) return;
      for (const attr of ["placeholder","title","aria-label"]) {
        const value = el.getAttribute(attr);
        if (!value) continue;
        const key = "data-frost-i18n-" + attr;
        if (!el.hasAttribute(key)) el.setAttribute(key, value);
        el.setAttribute(attr, pack[el.getAttribute(key)] || el.getAttribute(key));
      }
    });
  }
  let activePack = {};
  let observer;
  function apply(language) {
    const code = String(language || "en-US").split("-")[0].toLowerCase();
    activePack = packs[code] || {};
    document.documentElement.lang = language || "en-US";
    translateElement(document.body, activePack);
  }
  window.FROSTGPTI18N = { apply };
  document.addEventListener("DOMContentLoaded", () => {
    observer = new MutationObserver(() => translateElement(document.body, activePack));
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();