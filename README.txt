MENEX KEY SYSTEM - WEB PANEL

Dosyalar:
- index.html: Arayüz
- style.css: Tasarım ve animasyonlar
- app.js: API istemcisi
- config.js: Yalnızca herkese açık Worker API adresi

Kurulum:
1. config.js içindeki API_BASE_URL değerine Worker adresini yazın.
2. Dosyaları statik hosting sağlayıcınıza yükleyin.
3. Worker tarafında CORS için sitenin gerçek origin adresini tanımlayın.
4. Worker'ın /health endpoint'i bağlantı durumunu gösterir.

GÜVENLİK:
- CONNECT_SECRET veya başka bir ortak gizli anahtarı bu dosyalara koymayın.
- JavaScript dosya adını karmaşıklaştırmak, şifrelemek veya sağ tık engellemek gizli bilgi koruması sağlamaz.
- Tarayıcıya gönderilen her dosya ve içindeki değer kullanıcı tarafından incelenebilir.
- Ortak anahtar doğrulaması Worker tarafında kalmalı; kullanıcı kimliği ve yetkileri sunucu tarafında oturum/token ile kontrol edilmelidir.
- Firebase açık okuma/yazma kurallarıyla bırakılırsa, Worker dışından doğrudan erişim de mümkün olur.
