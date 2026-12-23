# Texts and pictures for a store page

What the Chrome Web Store and Microsoft Edge Add-ons ask for, ready to copy: every box below has a copy button. The package for both is [`berkeDark-web-2.0.zip`](../berkeDark-web-2.0.zip). Its name and short description, in English and Turkish, are inside it.

| Field | Answer |
| --- | --- |
| Visibility | Chrome: Unlisted, so that the store's search shows one berkeDark, the theme; whoever has the link installs this one. Edge: Public, because Edge takes no themes and this is the only berkeDark there |
| Store page | Edge: https://microsoftedge.microsoft.com/addons/detail/berkedark/fhohhilggaknmgdpmkbofbolhjkahlaj |
| Category | Chrome: Functionality & UI. Edge: Productivity |
| Price and regions | Free, all regions |
| Website | https://github.com/BerkeGulmen/berkeDark |
| Support | https://github.com/BerkeGulmen/berkeDark/issues |
| Privacy policy | https://github.com/BerkeGulmen/berkeDark/blob/main/web/PRIVACY.md |
| Does it access personal information? | Yes: after the user's yes it reads the replies on the page, on the user's computer only |
| Remote code | No |

## Pictures

| File | Where |
| --- | --- |
| [`logo-300x300.png`](logo-300x300.png) | Edge: extension logo. Chrome takes the icon from `web/icons/icon-128.png` |
| [`tile-440x280.png`](tile-440x280.png) | Small promotional tile |
| [`1-reply.png`](1-reply.png), [`2-code-and-edits.png`](2-code-and-edits.png), [`3-before-after.png`](3-before-after.png), [`4-question.png`](4-question.png) | Screenshots, 1280 × 800 |

## Description, English

```text
Give claude.ai the look of a berkeDark terminal: calm for long evenings, and clear, because different things look different.

WHAT YOU GET
• One deep blue background, one monospaced font, thin blue lines instead of boxes
• Your own messages in turquoise italic on a wine-red band, so that you find your questions at a glance
• Replies in warm cream: headings by level, lists, tables and links each in a colour of their own
• Calm backgrounds under the added and removed lines of an edit
• If you say yes to it: numbers, dates, labels, file paths, commands and program code in berkeDark's own colours too

It works in chats and in Code sessions, whether the site is set to Light or Dark. The font, JetBrains Mono, comes with it. There is nothing to set up.

ONE QUESTION, AND YOUR PRIVACY
After installation a page asks you whether numbers, dates, file paths and code may be coloured too. To find them, the extension has to read the replies, their code and the tools' status lines on the page. It does so on your computer, for these colours only, and only after your yes. It does not read the input box or your own messages. It saves nothing but your yes or no and sends nothing anywhere. With a no you get the look alone, which reads nothing. You can change your answer at any time: click the icon in the toolbar.

It works on this one site; no other website is touched.

ONE PROJECT
berkeDark is also a theme for the browser's frame, a theme for VS Code, and a set of colours for the terminal and the AI tools you run in it. Everything, with the source of this extension:
https://github.com/BerkeGulmen/berkeDark

Free for personal and other non-commercial use, and for work inside your company; the licences are in the repository.

This is an independent project. It is not made, endorsed or supported by Anthropic. Claude is a trademark of Anthropic, PBC.
```

## Description, Turkish

```text
claude.ai'ye berkeDark terminalinin görünümünü verir: uzun akşamlarda gözü yormaz; farklı şeyler farklı göründüğü için rahat okunur.

NELER DEĞİŞİYOR
• Tek bir derin mavi zemin, tek bir eş aralıklı yazı tipi, kutular yerine ince mavi çizgiler
• Kendi iletileriniz şarap kırmızısı bir şeritte, turkuaz ve italik; sorduğunuzu bir bakışta bulursunuz
• Yanıtlar sıcak bir krem renginde: her düzeydeki başlık, listeler, tablolar ve bağlantılar kendi renginde
• Değişikliklerde eklenen ve silinen satırların altında gözü yormayan zeminler
• Evet derseniz sayılar, tarihler, etiketler, dosya yolları, komutlar ve program kodu da berkeDark'ın renklerinde

Sohbetlerde de Code oturumlarında da çalışır; sitenin Açık ya da Koyu olması fark etmez. JetBrains Mono yazı tipi içinde gelir. Ayar gerektirmez.

TEK SORU VE GİZLİLİĞİNİZ
Kurulumdan sonra açılan sayfa size bir şey sorar: sayılar, tarihler, dosya yolları ve kod da renklensin mi? Eklentinin bunları bulabilmesi için sayfadaki yanıtları, içlerindeki kodu ve araçların durum satırlarını okuması gerekir. Bu iş bilgisayarınızda, yalnız bu renkler için ve yalnız siz evet derseniz yapılır. Yazı kutusunu ve sizin iletilerinizi okumaz. Evet ya da hayır yanıtınız dışında hiçbir şey saklamaz, hiçbir yere bir şey göndermez. Hayır derseniz yalnız görünüm uygulanır; görünüm hiçbir şey okumaz. Yanıtınızı istediğiniz zaman araç çubuğundaki simgeye tıklayarak değiştirebilirsiniz.

Yalnız bu sitede çalışır; başka hiçbir siteye dokunmaz.

TEK PROJE
berkeDark'ın tarayıcı çerçevesi için bir teması, VS Code teması, terminal ve terminalde çalışan yapay zekâ araçları için renkleri de var. Hepsi, bu eklentinin kaynağıyla birlikte:
https://github.com/BerkeGulmen/berkeDark

Kişisel ve ticari olmayan her kullanım için, ayrıca şirketinizin kendi işlerinde ücretsizdir; lisans koşulları aynı adrestedir.

Bağımsız bir projedir. Anthropic tarafından yapılmamıştır; Anthropic'in onayı ya da desteği yoktur. Claude, Anthropic, PBC'nin markasıdır.
```

## Search terms (Edge)

One per line, for the English page:

```text
dark theme
claude.ai
terminal look
monospaced font
code colours
```

For the Turkish page:

```text
koyu tema
claude.ai
terminal görünümü
eş aralıklı yazı tipi
kod renkleri
```

## Purpose and permissions

Single purpose:

```text
Gives the website claude.ai the look of a berkeDark terminal: its colours, its monospaced font and, if the user agrees, a colour of their own for numbers, dates, labels, file paths, commands and code in the replies and tool status lines.
```

Why `storage`:

```text
Saves one value on the user's computer: whether the user has said yes or no to colouring words in the replies. Nothing else is saved.
```

Why access to `https://claude.ai/*`:

```text
The extension changes the look of this one site, so its stylesheet has to be applied there. After the user's consent, given on a page of the extension, a content script reads the text of the assistant's replies, their code and the status lines of tools on the page to find numbers, dates, labels, file paths, web addresses, commands and words of program code, and marks the corresponding text ranges with the CSS Custom Highlight API so that the stylesheet can colour them. The text is processed in the browser's memory; it is not saved and not sent, and the page's content is not changed. No other site is accessed.
```

## Notes for the people who test it

```text
Sign in at https://claude.ai with any account; a free one is enough.
1. After the installation a page with one question opens. Choose "Yes, colour them".
2. Open a chat and ask: Show me a short table and a Python example. The page has berkeDark's colours and font; numbers, dates, file paths and code have colours of their own.
3. Click the berkeDark icon in the toolbar and choose "No, only the look": these extra colours disappear at once, also in tabs that are already open.
```
