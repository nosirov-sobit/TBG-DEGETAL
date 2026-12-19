(() => {
    'use strict';
    const strings = {
      title:['Ko‘chatlar katalogi','Каталог саженцев','Plant catalogue'],
      language:['Til','Язык','Language'],
      published:['Yangilangan sana','Дата обновления','Updated'],
      note:['Narx va mavjud miqdorni Botanika bog‘i bilan aniqlashtiring. Buyurtma avtomatik yuborilmaydi.',
            'Уточните цену и наличие в Ботаническом саду. Заказ не отправляется автоматически.',
            'Please confirm prices and availability with the garden. Orders are never sent automatically.'],
      unit:['so‘m','сум','UZS'],
      stock:['Sotuvda','В наличии','In stock'],
      sold:['Hozircha qolmagan','Нет в наличии','Out of stock'],
      loading:['Katalog yuklanmoqda…','Загрузка каталога…','Loading catalogue…'],
      retry:['Qayta urinish','Повторить','Try again'],
      empty:['Hozircha sotuvga ko‘chatlar qo‘yilmagan.','В каталоге пока нет саженцев.','There are no plants listed yet.'],
      error:['Katalogni yuklab bo‘lmadi. Internetga ulanishni tekshirib, qayta urinib ko‘ring.',
             'Не удалось загрузить каталог. Проверьте подключение к интернету и повторите попытку.',
             'The catalogue could not be loaded. Check your internet connection and try again.'],
      call:['Qo‘ng‘iroq qilish','Позвонить','Call'],
      telegram:['Telegram orqali bog‘lanish','Написать в Telegram','Open Telegram'],
      category:['Ko‘chat','Саженец','Plant']
    };
    const groups = new Map([
      ['Ignabargli',['Хвойное растение','Conifer']],
      ['Yaproqbargli daraxt',['Лиственное дерево','Broadleaf tree']],
      ['Manzarali buta',['Декоративный кустарник','Ornamental shrub']],
      ['Gulli o‘simlik',['Цветочное растение','Flowering plant']],
      ['Dorivor o‘simlik',['Лекарственное растение','Medicinal plant']],
      ['Boshqa',['Прочее','Other']]
    ]);
    const languages = ['uz','ru','en'];
    const list = document.querySelector('#items');
    let active, state = 'loading', products = [], date = '', phone = '', telegram = '', syncState = null;
    const t = key => strings[key][active];
    const clean = (value,limit) => typeof value === 'string' ?
      value.slice(0,limit).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim() : '';
    const validImage = s => window.GardenData.validPhoto(s);
    function node(tag, value, cls) {
      const el = document.createElement(tag);
      if (value) el.textContent = value;
      if (cls) el.className = cls;
      return el;
    }
    function read(json) {
      if (!json || !Array.isArray(json.products)) throw new Error();
      const contact = json.settings || {};
      const tel = typeof contact.phone === 'string' && contact.phone.length <= 40 ? contact.phone.trim() : '', digits = tel.replace(/\D/g,'');
      phone = /^\+?[0-9 ()-]+$/.test(tel) && /^\d{9,15}$/.test(digits) ? '+' + digits : '';
      const username = typeof contact.telegram === 'string' && contact.telegram.length <= 100 ? contact.telegram.trim().replace(/^@/,'') : '';
      telegram = /^[A-Za-z0-9_]{5,32}$/.test(username) ? 'https://t.me/' + username : '';
      const iso = clean(json.publishedAt,40);
      date = /^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d))?$/.test(iso) &&
        Number.isFinite(Date.parse(iso)) ? new Date(iso) : null;
      products = json.products.filter(p =>
        p && p.active === true && clean(p.name,120) && Number.isFinite(p.price) &&
        p.price > 0 && p.price <= Number.MAX_SAFE_INTEGER && Number.isSafeInteger(p.stock) && p.stock >= 0
      );
    }
    function link(url,label,description,cls) {
      const a = node('a',label,cls);
      a.href = url;
      a.rel = 'noreferrer noopener';
      a.setAttribute('aria-label',description);
      return a;
    }
    function card(p, format) {
      const el = node('article'), picture = node('div','','image'), body = node('div','','body');
      const sourceName = clean(p.name,120), category = clean(p.category,70);
      const name = /^gortenziya$/i.test(sourceName) ? ['Gortenziya','Гортензия','Hydrangea'][active] : sourceName;
      const img = node('img');
      img.alt = name;
      img.loading = 'lazy';
      img.decoding = 'async';
      function fallback() {
        img.onerror = null;
        img.alt = '';
        img.className = 'fallback';
        img.src = './garden-logo.png';
      }
      if (validImage(p.image)) {
        img.onerror = fallback;
        img.src = p.image;
      } else fallback();
      picture.append(img);
      const label = groups.has(category) ? (active ? groups.get(category)[active-1] : category) : t('category');
      body.append(node('div',label,'group'),node('h2',name));
      const latin = clean(p.latin,140);
      if (latin) body.append(node('p',latin,'latin'));
      const info = [clean(p.size,90),clean(p.sku,50)].filter(Boolean).join(' · ');
      if (info) body.append(node('p',info,'detail'));
      const description = clean(p.description,600);
      if (description) body.append(node('p',description,'detail'));
      const bottom = node('div','','bottom');
      const count = [p.stock + ' dona',p.stock + ' шт.',String(p.stock)][active];
      bottom.append(node('strong',format.format(p.price) + ' ' + t('unit'),'price'),
        node('span',p.stock ? t('stock') + ' · ' + count : t('sold'),p.stock ? 'stock' : 'stock empty'));
      body.append(node('div','','grow'),bottom);
      if (p.stock && (phone || telegram)) {
        const actions = node('div','','actions');
        if (phone) {
          const text = phone.replace(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/, '+998 $1 $2 $3 $4');
          actions.append(link('tel:' + phone,text,t('call') + ' ' + text));
        }
        if (telegram) actions.append(link(telegram,'Telegram',t('telegram'),'telegram'));
        body.append(actions);
      }
      el.append(picture,body);
      return el;
    }
    function publishedAt(locale) {
      const zone = 'Asia/Tashkent';
      if (active) return new Intl.DateTimeFormat(locale,{timeZone:zone,day:'numeric',month:'long',year:'numeric'}).format(date);
      const parts = new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(date);
      const value = key => Number(parts.find(part => part.type === key).value);
      const months = 'yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr'.split(' ');
      return value('year') + '-yil ' + value('day') + '-' + months[value('month') - 1];
    }
    function render() {
      const lang = location.hash.slice(1) || new URLSearchParams(location.search).get('lang');
      active = Math.max(0,languages.indexOf(lang));
      document.documentElement.lang = languages[active];
      document.getElementById('syncState').textContent=syncLabel();
      document.getElementById('catalogRefresh').textContent=t('retry');
      document.getElementById('catalogRefresh').disabled=syncState?.status==='loading';
      document.querySelector('nav').setAttribute('aria-label',t('language'));
      document.querySelectorAll('nav a').forEach((a,i) => {
        if (i === active) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current');
      });
      document.title = t('title') + ' · Tashkent Botanical Garden';
      document.querySelector('h1').textContent = t('title');
      document.querySelector('.note').textContent = t('note');
      const locale = ['uz-UZ','ru-RU','en-GB'][active];
      document.getElementById('published').textContent = state === 'ok' && date ?
        t('published') + ' · ' + publishedAt(locale) : '';
      if (state !== 'ok' || !products.length) {
        const box = node('div','','status');
        box.append(node('p',t(state === 'ok' ? 'empty' : state)));
        if (state === 'error') {
          const button = node('button',t('retry'));
          button.onclick = load;
          box.append(button);
        }
        list.textContent = ''; list.append(box);
        return;
      }
      const format = new Intl.NumberFormat(locale,{maximumFractionDigits:2});
      list.textContent = ''; list.append(...products.map(p => card(p,format)));
    }
    function load() { return window.GardenData.refresh(); }
    function syncLabel() {
      if (!syncState) return '';
      const labels={
        live:['Umumiy baza ulangan','Общая база подключена','Shared database connected'],
        loading:['Yangilanmoqda…','Обновление…','Updating…'],
        cached:['Saqlangan nusxa','Сохранённая копия','Saved copy'],
        offline:['Saqlangan nusxa · internetni tekshiring','Сохранённая копия · проверьте интернет','Saved copy · check your connection'],
        error:['Yangilanish olinmadi','Не удалось обновить','Update unavailable'],
        unconfigured:['Umumiy ulanish faollashtirilmagan','Общее подключение не активировано','Shared connection is not activated']
      };
      const label=(labels[syncState.status]||labels.error)[active];
      return label+(syncState.updatedAt?' · '+new Date(syncState.updatedAt).toLocaleString(['uz-UZ','ru-RU','en-GB'][active],{timeZone:'Asia/Tashkent'}):'');
    }
    window.addEventListener('hashchange',render);
    window.addEventListener('pageshow',event => {if (event.persisted) load()});
    document.getElementById('catalogRefresh').onclick=load;
    window.GardenData.subscribe(next => {
      syncState=next;
      if(next.updatedAt){read(next.catalog);state='ok';}
      else state=next.status==='loading'?'loading':'error';
      render();
    });
    window.GardenData.start();
  })();
